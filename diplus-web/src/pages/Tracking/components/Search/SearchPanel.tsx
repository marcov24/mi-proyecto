/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { format } from "date-fns";
import { Search, EyeOff, Loader } from "lucide-react";
import { ExportSelect } from "../../../../components/ExportSelect";
import type { FilterProps, ITruckTrackingData } from "../../../../types/tracking";
import type { CompareValues, TripSelection } from '../../utils/types';

interface SearchPanelProps {
  filters: FilterProps;
  isFetching: boolean;
  isLoadingTrip: boolean;
  pointCount: number;
  tempCompareValues: CompareValues;
  appliedCompareValues: CompareValues;
  selectedTrip: TripSelection | null;
  combinedData: ITruckTrackingData[];
  showSearchPanel: boolean;
  onSubmit: (values: any) => void;
  onFieldChange: (field: string, value: any) => void;
  onApplyRangeChanges: () => void;
  onClearTripSelection: () => void;
  onSetTempCompareValues: (values: CompareValues) => void;
  onSetShowSearchPanel: (show: boolean) => void;
  onRefetch: () => void;
}

export const SearchPanel: React.FC<SearchPanelProps> = ({
  filters,
  isFetching,
  isLoadingTrip,
  pointCount,
  tempCompareValues,

  selectedTrip,
  combinedData,
  showSearchPanel,
  onSubmit,
  onFieldChange,
  onApplyRangeChanges,
  onClearTripSelection,
  onSetTempCompareValues,
  onSetShowSearchPanel,
  onRefetch,
}) => {
  if (!showSearchPanel) return null;

  return (
    <div className="w-[220px] p-2 bg-transparent">
      <div className="flex justify-between gap-1 items-center">
        <div className="rounded-[8px] py-0.5 px-2 font-semibold text-[10px] leading-3 text-blue-400 mb-1 text-left">
          Búsqueda |{" "}
          <span className="text-blue-400">{pointCount} Pts</span>
        </div>
        <button
          onClick={() => onSetShowSearchPanel(false)}
          className="bg-zinc-700 hover:bg-zinc-600 text-white rounded-md p-0.5 cursor-pointer flex items-center justify-center transition-colors mb-1"
          title="Ocultar panel de búsqueda"
        >
          <EyeOff className="size-2.5" />
        </button>
      </div>

      <Formik
        initialValues={{
          selectedDate: format(new Date(filters.startDate), "yyyy-MM-dd"),
          compareField: "caudalFlow",
          min: 0,
          max: 100,
          trama: "",
        }}
        validationSchema={Yup.object({
          selectedDate: Yup.string()
            .required("Campo requerido")
            .test(
              "is-less-or-equal-now",
              "La fecha no puede ser mayor que la fecha actual",
              function (value) {
                return new Date(value) <= new Date();
              }
            ),
          compareField: Yup.string().required("Campo requerido"),
          min: Yup.number().min(0, "Mínimo 0").required("Campo requerido"),
          max: Yup.number().min(0, "Mínimo 0").required("Campo requerido"),
        })}
        onSubmit={onSubmit}
      >
        {({ setFieldValue }) => (
          <Form>
            <div className="flex flex-col gap-1 pl-1">
              <div className="flex flex-col gap-0.5">
                <label className="text-zinc-300 text-left text-[9px] font-medium">
                  Fecha:
                </label>
                <Field
                  type="date"
                  name="selectedDate"
                  className="px-1 py-0 h-5 text-[9px] rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                  disabled={isFetching}
                />
                <ErrorMessage
                  name="selectedDate"
                  component="p"
                  className="text-red-500 text-[8px]"
                />
              </div>

              <div className="mt-1">
                <button
                  type="submit"
                  disabled={isFetching || isLoadingTrip}
                  className={`w-full flex items-center justify-center gap-1 px-2 py-0.5 text-[9px] text-white rounded-md transition-colors font-medium cursor-pointer ${(isFetching || isLoadingTrip)
                    ? "bg-zinc-700 text-zinc-400 cursor-not-allowed"
                    : "bg-[#3B82F6] hover:bg-[#3B82F6]/80"
                    }`}
                >
                  {(isFetching || isLoadingTrip) ? (
                    <>
                      <Loader className="size-2.5 text-white animate-spin" />
                      Buscando...
                    </>
                  ) : (
                    <>
                      <Search className="size-2.5 text-white" />
                      Buscar
                    </>
                  )}
                </button>
                {pointCount === 0 && (
                  <div className="mt-1 py-1 bg-rose-500/[0.3] rounded-sm px-1">
                    <p className="text-[9px] text-rose-400 leading-none">
                      Sin registros
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-0.5 mt-1">
                <label className="text-zinc-300 text-left text-[9px] font-medium">
                  Campo a comparar
                </label>
                <Field
                  as="select"
                  name="compareField"
                  className="bg-black px-1 py-0 h-5 text-[9px] rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                  disabled={isFetching}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                    const value = e.target.value;
                    setFieldValue("compareField", value);
                    onFieldChange("compareField", value);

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

                    if (selectedTrip || combinedData.length > 0) {
                      onRefetch();
                    }
                  }}
                >
                  <option value="speed">Velocidad</option>
                  <option value="caudalFlow">Caudal</option>
                </Field>
                <ErrorMessage
                  name="compareField"
                  component="p"
                  className="text-red-500 text-[8px] text-left"
                />
              </div>

              <div className="grid grid-cols-2 gap-1 mt-1">
                <div className="flex flex-col gap-0.5">
                  <label className="text-zinc-300 text-left text-[9px] font-medium">
                    Mín:
                  </label>
                  <Field
                    type="number"
                    name="min"
                    className="px-1 py-0 h-5 text-[9px] rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                    disabled={isFetching}
                  />
                  <ErrorMessage
                    name="min"
                    component="p"
                    className="text-red-500 text-[8px] text-left"
                  />
                </div>
                <div className="flex flex-col gap-0.5">
                  <label className="text-zinc-300 text-left text-[9px] font-medium">
                    Máx:
                  </label>
                  <Field
                    type="number"
                    name="max"
                    className="px-1 py-0 h-5 text-[9px] rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                    disabled={isFetching}
                  />
                  <ErrorMessage
                    name="max"
                    component="p"
                    className="text-red-500 text-[8px] text-left"
                  />
                </div>
              </div>

              {/* Compare Values Controls */}
              <div className="grid grid-cols-3 gap-1 mt-1">
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-1">
                    {filters.compareField === "caudalFlow" ? (
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                    ) : (
                      <div className="w-1.5 h-1.5 bg-red-500 rounded-full"></div>
                    )}
                    <label className="text-zinc-300 text-[8px] font-medium">
                      Mín
                    </label>
                  </div>
                  <input
                    type="number"
                    value={tempCompareValues.min}
                    onChange={(e) =>
                      onSetTempCompareValues({
                        ...tempCompareValues,
                        min: Number(e.target.value),
                      })
                    }
                    className="px-1 py-0 h-5 text-[9px] text-center rounded-md focus:border-blue-500 bg-transparent border border-zinc-700 text-zinc-100 disabled:opacity-50"
                    disabled={isFetching}
                  />
                </div>
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 bg-yellow-500 rounded-full"></div>
                    <label className="text-zinc-300 text-[8px] font-medium">
                      Med
                    </label>
                  </div>
                  <input
                    type="number"
                    value={tempCompareValues.medium}
                    onChange={(e) =>
                      onSetTempCompareValues({
                        ...tempCompareValues,
                        medium: Number(e.target.value),
                      })
                    }
                    className="px-1 py-0 h-5 text-[9px] text-center rounded-md focus:border-blue-500 bg-transparent border border-zinc-700 text-zinc-100 disabled:opacity-50"
                    disabled={isFetching}
                  />
                </div>
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-1">
                    {filters.compareField === "caudalFlow" ? (
                      <div className="w-1.5 h-1.5 bg-red-500 rounded-full"></div>
                    ) : (
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                    )}
                    <label className="text-zinc-300 text-[8px] font-medium">
                      Máx
                    </label>
                  </div>
                  <input
                    type="number"
                    value={tempCompareValues.max}
                    onChange={(e) =>
                      onSetTempCompareValues({
                        ...tempCompareValues,
                        max: Number(e.target.value),
                      })
                    }
                    className="px-1 py-0 h-5 text-[9px] text-center rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                    disabled={isFetching}
                  />
                </div>
              </div>

              <div className="mt-2">
                <button
                  type="button"
                  onClick={onApplyRangeChanges}
                  className="w-full px-1 py-0.5 text-[9px] bg-[#10B981] text-white rounded-md hover:bg-[#10B981]/80 transition-colors font-medium cursor-pointer"
                >
                  ✅ Aplicar
                </button>
                <ExportSelect
                  data={combinedData}
                  fileName="historial"
                  disabled={!pointCount || isFetching || isLoadingTrip}
                  className="w-full mt-1 justify-center !bg-warning-500 !text-white !text-[9px] !h-5 !py-0"
                />
              </div>

              {/* Trip Selection Display */}
              {selectedTrip && (
                <div className="mt-1 p-1 bg-blue-600/20 border border-blue-500/50 rounded-lg">
                  <div className="flex justify-between items-center mb-1">
                    <div className="text-blue-300 text-[9px] font-medium">
                      📍 Viaje Select
                    </div>
                    <button
                      onClick={onClearTripSelection}
                      className="text-red-400 hover:text-red-300 text-[8px] px-1 py-0.5 bg-red-600/20 rounded transition-colors"
                    >
                      Limpiar
                    </button>
                  </div>

                  <div className="flex flex-col gap-1 text-[9px]">
                    <div className="flex items-center gap-1">
                      <span className="text-blue-300">{selectedTrip.unit}</span>
                      <span className="text-zinc-400">Viaje #{selectedTrip.tripIndex}</span>
                    </div>
                    {selectedTrip.operator && (
                      <span className="text-yellow-300 text-[8px] bg-yellow-600/20 px-1 py-0 rounded self-start">
                        {selectedTrip.operator}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
};