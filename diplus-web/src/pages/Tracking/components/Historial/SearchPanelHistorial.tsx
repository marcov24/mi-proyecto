/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { Formik, Form, Field } from "formik";
import * as Yup from "yup";
import { Loader, Search } from "lucide-react";
import { ExportSelect } from "../../../../components/ExportSelect";
import type { FilterProps, ITruckTrackingData } from "../../../../types/tracking";

interface SearchPanelHistorialProps {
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
  onSubmit: (values: any) => void;
  onApplyRangeChanges: () => void;
  onSetTempCompareValues: (values: any) => void;
  visualizationState: {
    loadStatus: string;
    filterMin: number;
    filterMax: number;
  };
  onApplyVisualizationChanges: (values: any) => void;
  geofenceListData?: any[];
  showGeofenceFilter?: boolean;
}

export const SearchPanelHistorial: React.FC<SearchPanelHistorialProps> = ({
  filters,
  isFetching,
  pointCount,
  tempCompareValues,
  appliedCompareValues,
  data,
  truckList,
  onSubmit,
  onSetTempCompareValues,
  onApplyRangeChanges,
  visualizationState,
  onApplyVisualizationChanges,
  geofenceListData = [],
  showGeofenceFilter = false,
}) => {
  const [tempVisState, setTempVisState] = React.useState(visualizationState);

  React.useEffect(() => {
    setTempVisState(visualizationState);
  }, [visualizationState]);

  return (
    <div className="absolute top-2 left-2 bg-black/85 rounded-xl shadow-lg p-2 z-10 w-[200px]">
      <div className="flex justify-between gap-1">
        <div className="rounded-[8px] py-0.5 px-2 font-semibold text-[10px] leading-3 text-blue-400 mb-1 text-left">
          Búsqueda Historial |{" "}
          <span className="text-blue-400">{pointCount} Pts</span>
        </div>
      </div>
      <Formik
        initialValues={{
          startDate: filters.startDate || "",
          endDate: filters.endDate || "",
          unit: filters.unit || "all",
          compareField: filters.compareField || "caudalFlow",
          min: filters.min,
          max: filters.max,
          geofenceId: filters.geofenceId || "all",
        }}
        validationSchema={Yup.object({
          startDate: Yup.string().required("Requerido"),
          endDate: Yup.string().required("Requerido"),
          compareField: Yup.string().required("Requerido"),
          min: Yup.number().min(0).required("Req"),
          max: Yup.number().min(0).required("Req"),
        })}
        onSubmit={(values) => {
          console.log("SearchPanelHistorial.onSubmit triggered", values);
          onSubmit(values);
        }}
      >
        {({ setFieldValue, values }) => {
          return (
            <Form className="flex flex-col gap-1">
              <div className="flex flex-col gap-1 pl-1">
                {/* Date Fields */}
                <div className="flex flex-col gap-1">
                  <div className="flex flex-col gap-0.5">
                    <label className="text-zinc-300 text-left text-[9px] font-medium">
                      Inicio:
                    </label>
                    <Field
                      type="date"
                      name="startDate"
                      className="px-1 py-0 h-5 text-[9px] rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                      disabled={isFetching}
                    />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <label className="text-zinc-300 text-left text-[9px] font-medium">
                      Fin:
                    </label>
                    <Field
                      type="date"
                      name="endDate"
                      className="px-1 py-0 h-5 text-[9px] rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                      disabled={isFetching}
                    />
                  </div>
                </div>

                {/* Unit Field */}
                <div className="flex flex-col gap-0.5 mt-1">
                  <label className="text-zinc-300 text-left text-[9px] font-medium">
                    Unidad:
                  </label>
                  <Field
                    as="select"
                    name="unit"
                    className="w-full bg-black px-1 py-0 h-5 text-[9px] rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                    disabled={isFetching}
                  >
                    <option value="all">Todas</option>
                    {truckList.map((truck, i) => (
                      <option key={i} value={truck}>
                        {truck}
                      </option>
                    ))}
                  </Field>
                </div>

                {/* Geofence Field (Optional) */}
                {showGeofenceFilter && (
                  <div className="flex flex-col gap-0.5 mt-1">
                    <label className="text-zinc-300 text-left text-[9px] font-medium">
                      Geocerca:
                    </label>
                    <Field
                      as="select"
                      name="geofenceId"
                      className="w-full bg-black px-1 py-0 h-5 text-[9px] rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                      disabled={isFetching}
                    >
                      <option value="all">Todas</option>
                      {geofenceListData.map((geo, i) => (
                        <option key={i} value={geo.id}>
                          {geo.name}
                        </option>
                      ))}
                    </Field>
                  </div>
                )}

                {/* Compare Field */}
                <div className="flex flex-col gap-0.5 mt-1">
                  <label className="text-zinc-300 text-left text-[9px] font-medium">
                    Parámetro:
                  </label>
                  <Field
                    as="select"
                    name="compareField"
                    className="w-full bg-black px-1 py-0 h-5 text-[9px] rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                    disabled={isFetching}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                      const value = e.target.value;
                      setFieldValue("compareField", value);
                      if (value === "speed") {
                        setFieldValue("min", 0);
                        setFieldValue("max", 120);
                      } else {
                        setFieldValue("min", 25);
                        setFieldValue("max", 100);
                      }
                    }}
                  >
                    <option value="speed">Velocidad</option>
                    <option value="caudalFlow">Caudal</option>
                    <option value="consumption">Consumo (Volumétrico)</option>
                  </Field>
                </div>

                {/* Min/Max Filters */}
                <div className="grid grid-cols-2 gap-1 mt-1">
                  <div className="flex flex-col gap-0.5">
                    <label className="text-zinc-400 text-[8px] font-medium">
                      Mín ({values.compareField === 'speed' ? 'km/h' : 'gal/h'})
                    </label>
                    <Field
                      type="number"
                      name="min"
                      className="px-1 py-0 h-5 text-[9px] rounded-md focus:border-blue-500 bg-zinc-900 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                      disabled={isFetching}
                    />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <label className="text-zinc-400 text-[8px] font-medium">
                      Máx ({values.compareField === 'speed' ? 'km/h' : 'gal/h'})
                    </label>
                    <Field
                      type="number"
                      name="max"
                      className="px-1 py-0 h-5 text-[9px] rounded-md focus:border-blue-500 bg-zinc-900 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                      disabled={isFetching}
                    />
                  </div>
                </div>

                <div className="mt-2">
                  <button
                    type="submit"
                    disabled={isFetching}
                    className={`w-full flex items-center justify-center gap-1 px-2 py-1 text-[9px] text-white rounded-md transition-colors font-medium cursor-pointer ${isFetching
                      ? "bg-zinc-700 text-zinc-400 cursor-not-allowed"
                      : "bg-[#3B82F6] hover:bg-[#3B82F6]/80"
                      }`}
                  >
                    {isFetching ? (
                      <>
                        <Loader className="size-2.5 text-white animate-spin" />{" "}
                        <p>Buscando...</p>
                      </>
                    ) : (
                      <>
                        <Search className="size-2.5 text-white" />
                        <p>Buscar</p>
                      </>
                    )}
                  </button>
                  {pointCount === 0 && (
                    <div className="mt-1 py-1 bg-rose-500/[0.3] rounded-sm px-1">
                      <p className="text-[9px] text-rose-400 leading-none text-center">
                        Sin datos
                      </p>
                    </div>
                  )}
                  <ExportSelect
                    data={data}
                    fileName="historial"
                    disabled={!pointCount || isFetching}
                    className="w-full mt-1 justify-center !bg-warning-500 !text-white !text-[9px] !h-5 !py-0"
                  />
                </div>

                {/* Visual Filters / Legend */}
                <div className="bg-zinc-800/40 p-1.5 rounded-lg border border-zinc-700/50 mt-1">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-col gap-1 border-b border-zinc-700/50 pb-1 mb-1">
                      <div className="flex flex-col gap-0.5">
                        <label className="text-zinc-300 text-left text-[9px] font-medium">
                          Estado carga:
                        </label>
                        <select
                          value={tempVisState.loadStatus}
                          className="w-full bg-black px-1 py-0 h-5 text-[9px] rounded-sm focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                          disabled={isFetching}
                          onChange={(e) => {
                            const newState = { ...tempVisState, loadStatus: e.target.value };
                            setTempVisState(newState);
                            onApplyVisualizationChanges(newState);
                          }}
                        >
                          <option value="all">Todos</option>
                          <option value="full">Lleno</option>
                          <option value="empty">Vacío</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1">
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-1">
                          <div className={`w-1.5 h-1.5 rounded-full ${values.compareField === "caudalFlow" ? 'bg-green-500' : 'bg-red-500'}`}></div>
                          <label className="text-zinc-400 text-[8px] font-medium">Mín</label>
                        </div>
                        <input
                          type="number"
                          value={tempCompareValues.min}
                          className="px-1 py-0 h-5 text-[9px] rounded-sm focus:border-blue-500 bg-zinc-900 border border-zinc-700 text-zinc-100 disabled:opacity-50 text-center"
                          disabled={isFetching}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            onSetTempCompareValues({ ...tempCompareValues, min: Number(e.target.value) });
                          }}
                        />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 bg-yellow-500 rounded-full"></div>
                          <label className="text-zinc-400 text-[8px] font-medium">Med</label>
                        </div>
                        <input
                          type="number"
                          value={tempCompareValues.medium}
                          className="px-1 py-0 h-5 text-[9px] rounded-sm focus:border-blue-500 bg-zinc-900 border border-zinc-700 text-zinc-100 disabled:opacity-50 text-center"
                          disabled={isFetching}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            onSetTempCompareValues({ ...tempCompareValues, medium: Number(e.target.value) });
                          }}
                        />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-1">
                          <div className={`w-1.5 h-1.5 rounded-full ${values.compareField === "caudalFlow" ? 'bg-orange-500' : 'bg-green-500'}`}></div>
                          <label className="text-zinc-400 text-[8px] font-medium">Máx</label>
                        </div>
                        <input
                          type="number"
                          value={tempCompareValues.max}
                          className="px-1 py-0 h-5 text-[9px] rounded-sm focus:border-blue-500 bg-zinc-900 border border-zinc-700 text-zinc-100 disabled:opacity-50 text-center"
                          disabled={isFetching}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            onSetTempCompareValues({ ...tempCompareValues, max: Number(e.target.value) });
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
                      className="w-full mt-1 px-1 py-1 text-[9px] bg-emerald-600 text-white rounded-sm hover:bg-emerald-500 transition-colors font-semibold shadow-sm flex items-center justify-center gap-1"
                    >
                      <span>✅ Aplicar</span>
                    </button>
                  </div>
                </div>

                <div className="mt-1 bg-zinc-800/50 rounded-md w-full p-1">
                  <div className="text-zinc-300 text-[9px] font-medium mb-1">
                    Leyenda
                  </div>
                  {values.compareField === "caudalFlow" ? (
                    <div className="grid grid-cols-4 w-full text-[8px] ">
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-1 bg-green-500 mb-0.5"></div>
                        <span className="text-green-400 text-[8px]">
                          ≤ Mín
                        </span>
                        <span className="text-green-400 font-medium">
                          0-{appliedCompareValues.min}
                        </span>
                      </div>
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-1 bg-yellow-500 mb-0.5"></div>
                        <span className="text-yellow-400 text-[8px]">
                          ≤ Med
                        </span>
                        <span className="text-yellow-400 font-medium">
                          {appliedCompareValues.min + 1}-{appliedCompareValues.medium}
                        </span>
                      </div>
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-1 bg-orange-500 mb-0.5"></div>
                        <span className="text-orange-400 text-[8px]">
                          ≤ Máx
                        </span>
                        <span className="text-orange-400 font-medium">
                          {appliedCompareValues.medium + 1}-{appliedCompareValues.max}
                        </span>
                      </div>
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-1 bg-red-500 mb-0.5"></div>
                        <span className="text-red-400 text-[8px]">
                          {">"} Máx
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 w-full text-[8px]">
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-1 bg-red-500 mb-0.5"></div>
                        <span className="text-red-400 text-[8px]">
                          ≤ Mín
                        </span>
                      </div>
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-1 bg-orange-500 mb-0.5"></div>
                        <span className="text-orange-400 text-[8px]">
                          ≤ Med
                        </span>
                      </div>
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-1 bg-yellow-500 mb-0.5"></div>
                        <span className="text-yellow-400 text-[8px]">
                          ≤ Máx
                        </span>
                      </div>
                      <div className="flex flex-col items-center ">
                        <div className="w-full h-1 bg-green-500 mb-0.5"></div>
                        <span className="text-green-400 text-[8px]">
                          {">"} Máx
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
