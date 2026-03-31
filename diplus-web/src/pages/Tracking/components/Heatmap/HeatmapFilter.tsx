/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { Formik, Form, Field } from "formik";
import * as Yup from "yup";
import { Loader, Search } from "lucide-react";

interface HeatmapFilterProps {
  filters: {
    startDate: string;
    endDate: string;
    unit: string;
  };
  isFetching: boolean;
  pointCount: number;
  truckList: string[];
  onSubmit: (values: any) => void;
  visualField: string;
  setVisualField: (field: string) => void;
  showBottlenecks: boolean;
  setShowBottlenecks: (show: boolean) => void;
  loadStatus: 'all' | 'full' | 'empty';
  setLoadStatus: (status: 'all' | 'full' | 'empty') => void;
  min: number;
  max: number;
  bottleneckThreshold: number;
  setBottleneckThreshold: (value: number) => void;
  minBottleneckSpeed: number;
  setMinBottleneckSpeed: (value: number) => void;
  bottleneckRadius: number;
  setBottleneckRadius: (value: number) => void;
  // NEW PROPS
  minFlow: number;
  setMinFlow: (val: number) => void;
  maxFlow: number;
  setMaxFlow: (val: number) => void;
}

export const HeatmapFilter: React.FC<HeatmapFilterProps> = ({
  filters,
  isFetching,
  pointCount,
  truckList,
  onSubmit,
  visualField,
  setVisualField,
  showBottlenecks,
  setShowBottlenecks,
  loadStatus,
  setLoadStatus,
  min = 0,
  max = 100,
  bottleneckThreshold,
  setBottleneckThreshold,
  minBottleneckSpeed,
  setMinBottleneckSpeed,
  bottleneckRadius,
  setBottleneckRadius,
  minFlow,
  setMinFlow,
  maxFlow,
  setMaxFlow,
}) => {
  const [localBottleneckThreshold, setLocalBottleneckThreshold] = React.useState(bottleneckThreshold);
  const [localMinBottleneckSpeed, setLocalMinBottleneckSpeed] = React.useState(minBottleneckSpeed);
  const [localBottleneckRadius, setLocalBottleneckRadius] = React.useState(bottleneckRadius);

  React.useEffect(() => {
    setLocalBottleneckThreshold(bottleneckThreshold);
    setLocalMinBottleneckSpeed(minBottleneckSpeed);
    setLocalBottleneckRadius(bottleneckRadius);
  }, [bottleneckThreshold, minBottleneckSpeed, bottleneckRadius]);

  const applyBottleneckParams = () => {
    setBottleneckThreshold(localBottleneckThreshold);
    setMinBottleneckSpeed(localMinBottleneckSpeed);
    setBottleneckRadius(localBottleneckRadius);
  };

  return (
    <div className="absolute top-2 left-2 bg-black/85 rounded-xl shadow-lg p-2 z-10 w-[260px] max-h-[90vh] overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-700">
      <div className="flex justify-between gap-1.5">
        <div className="rounded-[8px] py-1 px-2 font-semibold text-xs leading-4 text-blue-400 mb-2 text-left">
          Heatmap |{" "}
          <span className="text-blue-400">{pointCount} Puntos</span>
        </div>
      </div>
      <Formik
        enableReinitialize
        initialValues={{
          startDate: filters.startDate,
          endDate: filters.endDate,
          unit: filters.unit,
        }}
        validationSchema={Yup.object({
          startDate: Yup.string().required("Requerido"),
          endDate: Yup.string().required("Requerido"),
        })}
        onSubmit={(values, { setSubmitting }) => {
          console.log("Submitting form with values:", values);
          onSubmit(values);
          setSubmitting(false);
        }}
      >
        {({ isSubmitting, submitForm }) => (
          <Form>
            <div className="flex flex-col gap-2 pl-2">
              {/* Start Date */}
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
              </div>

              {/* End Date */}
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
              </div>

              {/* Unit */}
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

              {/* Submit Button (Search) - Moved Up */}
              <div className="mt-2 mb-2 border-b border-zinc-700 pb-2">
                <button
                  type="button"
                  onClick={submitForm}
                  disabled={isFetching || isSubmitting}
                  className={`w-full flex items-center justify-center gap-2 px-2 py-1.5 text-xs text-white rounded-md transition-colors font-medium cursor-pointer ${isFetching
                    ? "bg-zinc-700 text-zinc-400 cursor-not-allowed"
                    : "bg-[#3B82F6] hover:bg-[#3B82F6]/80"
                    }`}
                >
                  {isFetching ? (
                    <>
                      <Loader className="size-3 text-white animate-spin" />{" "}
                      <p>Generando...</p>
                    </>
                  ) : (
                    <>
                      <Search className="size-3 text-white" />
                      <p>Realizar Búsqueda</p>
                    </>
                  )}
                </button>
              </div>

              {/* --- LOCAL VISUALIZATION CONTROLS (Client Side) --- */}

              {/* Visualize By */}
              <div className="flex flex-col gap-1">
                <label className="text-zinc-300 text-left text-xs font-medium">
                  Visualizar por:
                </label>
                <select
                  value={visualField}
                  onChange={(e) => setVisualField(e.target.value)}
                  className="w-full bg-black px-2 py-0 h-7 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                  disabled={isFetching}
                >
                  <option value="speed">Velocidad (km/h)</option>
                  <option value="caudalFlow">Caudal (gal/h)</option>
                </select>
              </div>

              {/* Min/Max Flow Controls (Only visible for 'caudalFlow') */}
              {visualField === 'caudalFlow' && (
                <FlowControls
                  minFlow={minFlow}
                  setMinFlow={setMinFlow}
                  maxFlow={maxFlow}
                  setMaxFlow={setMaxFlow}
                />
              )}

              {/* Load Status Filter */}
              <div className="flex flex-col gap-1">
                <label className="text-zinc-300 text-left text-xs font-medium">
                  Estado de Carga:
                </label>
                <select
                  value={loadStatus}
                  onChange={(e) => setLoadStatus(e.target.value as 'all' | 'full' | 'empty')}
                  className="w-full bg-black px-2 py-0 h-7 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                  disabled={isFetching}
                >
                  <option value="all">Todos</option>
                  <option value="full">Cargado</option>
                  <option value="empty">Vacío</option>
                </select>
              </div>

              {/* Separated Analysis Sections */}
              <div className="flex flex-col gap-3 mt-2 pt-2 border-t border-zinc-700">

                {/* Bottleneck Section */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <label className="text-orange-400 text-left text-xs font-bold uppercase flex items-center gap-1">
                      Cuellos De Botella
                    </label>
                    <div
                      className={`w-7 h-3.5 rounded-full p-0.5 cursor-pointer transition-colors ${showBottlenecks ? 'bg-orange-600' : 'bg-zinc-600'}`}
                      onClick={() => setShowBottlenecks(!showBottlenecks)}
                    >
                      <div
                        className={`h-full aspect-square bg-white rounded-full shadow transition-transform ${showBottlenecks ? 'translate-x-3.5' : 'translate-x-0'}`}
                      />
                    </div>
                  </div>

                  {showBottlenecks && (
                    <div className="flex flex-col gap-2 mt-1 animate-in fade-in slide-in-from-top-2 bg-zinc-800/40 p-2 rounded border border-zinc-700/50">
                      {/* Speed Range */}
                      <div className="flex gap-2">
                        <div className="flex flex-col gap-1 w-1/2">
                          <label className="text-[9px] text-zinc-400">Vel. Mín (km/h)</label>
                          <input
                            type="number"
                            value={localMinBottleneckSpeed}
                            onChange={(e) => setLocalMinBottleneckSpeed(Number(e.target.value))}
                            className="bg-black px-2 py-0.5 h-5 text-xs rounded border border-zinc-600 text-white w-full"
                          />
                        </div>
                        <div className="flex flex-col gap-1 w-1/2">
                          <label className="text-[9px] text-zinc-400">Vel. Máx (km/h)</label>
                          <input
                            type="number"
                            value={localBottleneckThreshold}
                            onChange={(e) => setLocalBottleneckThreshold(Number(e.target.value))}
                            className="bg-black px-2 py-0.5 h-5 text-xs rounded border border-zinc-600 text-white w-full"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-[9px] text-zinc-400">Radio Agrupamiento (m)</label>
                        <input
                          type="number"
                          value={localBottleneckRadius}
                          onChange={(e) => setLocalBottleneckRadius(Number(e.target.value))}
                          className="bg-black px-2 py-0.5 h-5 text-xs rounded border border-zinc-600 text-white w-full"
                          step={10}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={applyBottleneckParams}
                        className="bg-orange-600/80 hover:bg-orange-500 text-white text-[9px] py-1 rounded font-bold transition-colors mt-1"
                      >
                        Aplicar
                      </button>
                    </div>
                  )}
                </div>

                {/* Consumption Section */}
                {/* <div className="flex flex-col gap-1 border-t border-zinc-800 pt-2">
                  <div className="flex items-center justify-between">
                    <label className="text-red-400 text-left text-xs font-bold uppercase flex items-center gap-1">
                      Alto Consumo
                    </label>
                    <div
                      className={`w-7 h-3.5 rounded-full p-0.5 cursor-pointer transition-colors ${showConsumption ? 'bg-red-600' : 'bg-zinc-600'}`}
                      onClick={() => setShowConsumption(!showConsumption)}
                    >
                      <div
                        className={`h-full aspect-square bg-white rounded-full shadow transition-transform ${showConsumption ? 'translate-x-3.5' : 'translate-x-0'}`}
                      />
                    </div>
                  </div>

                  {showConsumption && (
                    <div className="flex flex-col gap-2 mt-1 animate-in fade-in slide-in-from-top-2 bg-zinc-800/40 p-2 rounded border border-zinc-700/50">
                      <div className="flex flex-col gap-1">
                        <label className="text-[9px] text-zinc-400">Umbral Consumo (gal)</label>
                        <input
                          type="number"
                          value={localConsumptionThreshold}
                          onChange={(e) => setLocalConsumptionThreshold(Number(e.target.value))}
                          className="bg-black px-2 py-0.5 h-5 text-xs rounded border border-zinc-600 text-white w-full"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[9px] text-zinc-400">Longitud Máx (m)</label>
                        <input
                          type="number"
                          value={localMaxLineLength}
                          onChange={(e) => setLocalMaxLineLength(Number(e.target.value))}
                          className="bg-black px-2 py-0.5 h-5 text-xs rounded border border-zinc-600 text-white w-full"
                          step={10}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={applyConsumptionParams}
                        className="bg-red-600/80 hover:bg-red-500 text-white text-[9px] py-1 rounded font-bold transition-colors mt-1"
                      >
                        Aplicar
                      </button>
                    </div>
                  )}
                </div> */}
              </div>

              {/* Legend Integration */}
              <div className="mt-0 pt-4 border-t border-zinc-700">
                <h4 className="text-xs font-bold text-zinc-300 mb-2 uppercase tracking-tight">
                  {visualField === 'speed' ? 'Velocidad (km/h)' : 'Caudal (gal/h)'}
                </h4>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono text-zinc-400 font-bold w-6 text-right">{min.toFixed(0)}</span>
                  <div
                    className="flex-1 h-3 rounded-sm"
                    style={{
                      background: visualField === 'speed'
                        ? 'linear-gradient(to right, #FF0000, #FFFF00, #00FF00, #00FFFF, #0000FF)'
                        : 'linear-gradient(to right, #0000FF, #00FFFF, #00FF00, #FFFF00, #FF0000)'
                    }}
                  />
                  <span className="text-xs font-mono text-zinc-400 font-bold w-6">{max.toFixed(0)}</span>
                </div>
                <div className="flex justify-between w-full px-8">
                  <span className="text-[10px] text-zinc-400 uppercase font-semibold">Bajo</span>
                  <span className="text-[10px] text-zinc-400 uppercase font-semibold">Alto</span>
                </div>
              </div>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
};

const FlowControls = ({
  minFlow,
  setMinFlow,
  maxFlow,
  setMaxFlow
}: {
  minFlow: number;
  setMinFlow: (val: number) => void;
  maxFlow: number;
  setMaxFlow: (val: number) => void;
}) => {
  const [localMin, setLocalMin] = React.useState(minFlow);
  const [localMax, setLocalMax] = React.useState(maxFlow);

  // Sync with prop if it changes externally (e.g. init)
  React.useEffect(() => {
    setLocalMin(minFlow);
    setLocalMax(maxFlow);
  }, [minFlow, maxFlow]);

  return (
    <div className="flex flex-col gap-2 p-2 bg-zinc-800/40 rounded border border-zinc-700/50 animate-in fade-in zoom-in-95 duration-300">
      <div className="flex gap-2">
        <div className="flex flex-col gap-1 w-1/2">
          <label className="text-zinc-400 text-left text-[9px]">
            Min Caudal
          </label>
          <input
            type="number"
            value={localMin}
            onChange={(e) => setLocalMin(Number(e.target.value))}
            className="px-2 py-0.5 h-6 text-xs rounded bg-black border border-zinc-600 text-white w-full"
          />
        </div>
        <div className="flex flex-col gap-1 w-1/2">
          <label className="text-zinc-400 text-left text-[9px]">
            Max Caudal
          </label>
          <input
            type="number"
            value={localMax}
            onChange={(e) => setLocalMax(Number(e.target.value))}
            className="px-2 py-0.5 h-6 text-xs rounded bg-black border border-zinc-600 text-white w-full"
          />
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          setMinFlow(localMin);
          setMaxFlow(localMax);
        }}
        className="w-full bg-emerald-600/80 hover:bg-emerald-500 text-white text-[10px] py-1 rounded font-bold transition-colors uppercase"
      >
        Actualizar Escala
      </button>
    </div>
  );
};
