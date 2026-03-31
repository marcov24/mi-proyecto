/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import axios from "axios";
import RouteElements from "../../pages/Tracking/routeElement";
import { format, subDays } from "date-fns";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import clsx from "clsx";
import { useFetchData } from "@/hooks/useGlobalQueryV2";
// Types
import type {
  FilterProps,
  IGeofenceTrackingData,
  IGeofenceDescription,
} from "./types";
// Leaflet Draw
import {
  MapContainer,
  TileLayer,
  LayersControl,
  Circle,
  CircleMarker,
  Tooltip,
  FeatureGroup,
  Polygon,
  Polyline,
} from "react-leaflet";
import { EditControl } from "react-leaflet-draw";
import L, { LatLng } from "leaflet";
import { Loader, Search } from "lucide-react";
import GraphicTruck from "../../components/TrackingHistorical/GraphicTruck";
import { HeatmapLayer } from 'react-leaflet-heatmap-layer-v3';
import "leaflet-draw/dist/leaflet.draw.css";

import { useHandleFormSubmit } from "@/hooks/useMutation";
import { deleteDataRequest } from "@/api/api";

interface PendingShape {
  tempId: string;
  type: 'geocerca' | 'polilínea' | 'círculo';
  leafletId: number;
  data: any;
  layer: any;
  name: string;
  category: string;
}

// Transformar datos para react-leaflet-heatmap-layer-v3
interface HeatmapPoint {
  lat: number;
  lng: number;
  intensity: number;
}

const transformHeatmapData = (data: Array<[number, number, number]>): HeatmapPoint[] => {
  return data.map(([lat, lng, intensity]) => ({
    lat,
    lng, 
    intensity
  }));
};

interface TruckRoutes {
  id: number;
  n: string;
  b: {
    min_x: number;
    min_y: number;
    max_x: number;
    max_y: number;
    cen_x: number;
    cen_y: number;
  };
  p: {
    x: number;
    y: number;
    r: number;
  }[];
}

const ReportByGeofence = () => {
  const handleFormSubmit = useHandleFormSubmit();
  const [_loadingGlobal, setLoadingGlobal] = useState(false);

  const polygonRefs = useRef<{ [key: string]: L.Polygon}>({});
  const polylineRefs = useRef<{ [key: string]: L.Polyline}>({});
  const circleRefs = useRef<{ [key: string]: L.Circle}>({});
  
  // Declaración única de geofenceData
  const {
    data: geofenceData = [],
    refetch: refetchGeofence,
  } = useFetchData(
    "geofence",
    "geofence",
    ""
  );
  console.log("Geofence Data:", geofenceData);

  // --- ESTADOS ACTUALIZADOS PARA MULTIPLES FIGURAS ---
  const [pendingShapes, setPendingShapes] = useState<PendingShape[]>([]);
  // Estado para edición de figuras YA guardadas
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [editingName, setEditingName] = useState<string>("");
  const [editingCategory, setEditingCategory] = useState<string>("");

  const [editingColor, setEditingColor] = useState<string>("#1976d2");
  const [editingPolylineWeight, setEditingPolylineWeight] = useState<number>(20);
  
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const [showManualModal, setShowManualModal] = useState(false);
  const [manualCoords, setManualCoords] = useState<string>("");
  const [manualName, setManualName] = useState<string>("");
  const [manualCategory, setManualCategory] = useState<string>("");
  const [manualError, setManualError] = useState<string | null>(null);
  const [manualType, setManualType] = useState<'geocerca' | 'círculo' | 'polilínea'>('geocerca');
  const [manualCircleCenter, setManualCircleCenter] = useState<string>("");
  const [manualCircleRadius, setManualCircleRadius] = useState<string>("");

  const handleAddManualGeofence = () => {
    setManualError(null);
    if (manualType === 'círculo') {
      const parts = manualCircleCenter.split(",").map(p => p.trim());
      if (parts.length !== 2) {
        setManualError("Centro inválido. Usa formato: lat,lng");
        return;
      }
      const lat = parseFloat(parts[0]);
      const lng = parseFloat(parts[1]);
      const radius = parseFloat(manualCircleRadius);
      if (isNaN(lat) || isNaN(lng) || isNaN(radius) || radius <= 0) {
        setManualError("Centro o radio inválido.");
        return;
      }
      if (!manualName.trim()) {
        setManualError("El nombre es requerido.");
        return;
      }
      if (!manualCategory.trim()) {
        setManualError("La categoría es requerida.");
        return;
      }
      setPendingShapes(prev => [
        ...prev,
        {
          tempId: `manual-${Date.now()}`,
          type: 'círculo',
          leafletId: -1,
          data: { center: [lat, lng], radius },
          layer: null,
          name: manualName.trim(),
          category: manualCategory.trim(),
        }
      ]);
      setShowManualModal(false);
      setManualCircleCenter("");
      setManualCircleRadius("");
      setManualName("");
      setManualCategory("");
      setManualError(null);
      setManualType('geocerca');
      return;
    }

    const lines = manualCoords.split("\n").map(l => l.trim()).filter(Boolean);
    const coords: [number, number][] = [];
    for (const line of lines) {
      const parts = line.split(",").map(p => p.trim());
      if (parts.length !== 2) {
        setManualError("Formato inválido en: " + line);
        return;
      }
      const lat = parseFloat(parts[0]);
      const lng = parseFloat(parts[1]);
      if (isNaN(lat) || isNaN(lng)) {
        setManualError("Coordenadas inválidas en: " + line);
        return;
      }
      coords.push([lat, lng]);
    }
    if (manualType === 'geocerca' && coords.length < 3) {
      setManualError("Se requieren al menos 3 puntos para una geocerca.");
      return;
    }
    if (manualType === 'polilínea' && coords.length < 2) {
      setManualError("Se requieren al menos 2 puntos para una polilínea.");
      return;
    }
    if (!manualName.trim()) {
      setManualError("El nombre es requerido.");
      return;
    }
    if (!manualCategory.trim()) {
      setManualError("La categoría es requerida.");
      return;
    }
    setPendingShapes(prev => [
      ...prev,
      {
        tempId: `manual-${Date.now()}`,
        type: manualType,
        leafletId: -1,
        data: coords,
        layer: null,
        name: manualName.trim(),
        category: manualCategory.trim(),
      }
    ]);
    setShowManualModal(false);
    setManualCoords("");
    setManualName("");
    setManualCategory("");
    setManualError(null);
    setManualType('geocerca');
  };

  // --- LÓGICA DE GUARDADO ESPECÍFICA (NUEVO) ---
  const handleSaveSpecificShape = async (tempId: string) => {
    const shapeToSave = pendingShapes.find(s => s.tempId === tempId);
    if (!shapeToSave) return;

    const name = shapeToSave.name.trim();
    if (!name) {
      setSaveMessage("El nombre no puede estar vacío.");
      return;
    }
    const category = shapeToSave.category.trim();
    if (!category) {
      setSaveMessage("La categoría no puede estar vacía.");
      return;
    }

    let payload = null;

    // Lógica de construcción del payload (Bounds y Points) mantenida del original
    if (shapeToSave.type === 'geocerca') {
       const geofenceCoords = shapeToSave.data as [number, number][];
       // Necesitamos validar longitud
       if (geofenceCoords.length > 2) {
          const xs = geofenceCoords.map((p: [number, number]) => p[1]);
          const ys = geofenceCoords.map((p: [number, number]) => p[0]);
          const bounds = {
            min_x: Math.min(...xs),
            min_y: Math.min(...ys),
            max_x: Math.max(...xs),
            max_y: Math.max(...ys),
            cen_x: xs.reduce((a: number, b: number) => a + b, 0) / xs.length,
            cen_y: ys.reduce((a: number, b: number) => a + b, 0) / ys.length,
          };
          const points = geofenceCoords.map(([y, x]: [number, number]) => ({ x, y, r: 50 }));
          payload = { name, bounds, points, type: "geofence", category };
       }
    } else if (shapeToSave.type === 'círculo') {
        const { center, radius } = shapeToSave.data;
        const bounds = {
            min_x: center[1] - radius,
            min_y: center[0] - radius,
            max_x: center[1] + radius,
            max_y: center[0] + radius,
            cen_x: center[1],
            cen_y: center[0],
        };
        const points = [
            { x: center[1], y: center[0], r: radius },
            { x: center[1] + radius / 111320, y: center[0], r: radius }
        ];
        payload = { name, bounds, points, type: "circle", category };
    } else if (shapeToSave.type === 'polilínea') {
        const polylineCoords = shapeToSave.data as [number, number][];
        if (polylineCoords.length > 1) {
            const xs = polylineCoords.map((p: [number, number]) => p[1]);
            const ys = polylineCoords.map((p: [number, number]) => p[0]);
            const bounds = {
                min_x: Math.min(...xs),
                min_y: Math.min(...ys),
                max_x: Math.max(...xs),
                max_y: Math.max(...ys),
                cen_x: xs.reduce((a: number, b: number) => a + b, 0) / xs.length,
                cen_y: ys.reduce((a: number, b: number) => a + b, 0) / ys.length,
            };
            const points = polylineCoords.map(([y, x]: [number, number]) => ({ x, y, r: 20 }));
            payload = { name, bounds, points, type: "polyline", category };
        }
    }

    if (!payload) {
      setSaveMessage("Error: Datos de la figura inválidos.");
      return;
    }

    setSaving(true);
    setSaveMessage(null);

    try {
        await handleFormSubmit({
            isEdit: false,
            isPatch: false,
            endpoint: "geofence",
            data: payload,
            setLoadingGlobal,
        });
        
        // Éxito
        setSaveMessage(`${shapeToSave.type.charAt(0).toUpperCase() + shapeToSave.type.slice(1)} guardado exitosamente.`);
        
        // Remover del mapa (la capa visual de Draw)
        if (shapeToSave.layer) {
            shapeToSave.layer.remove();
        }

        setPendingShapes(prev => prev.filter(s => s.tempId !== tempId));

        refetchGeofence();

    } catch (error) {
        setSaveMessage(`Error al guardar el ${shapeToSave.type}.`);
        console.error("Error al guardar.", error);
    } finally {
        setSaving(false);
    }
  };

  const handleRemovePending = (tempId: string) => {
      const shape = pendingShapes.find(s => s.tempId === tempId);
      if(shape && shape.layer) {
          shape.layer.remove(); // Quitar del mapa visualmente
      }
      setPendingShapes(prev => prev.filter(s => s.tempId !== tempId));
  };

  // Guardado de EDICIÓN (para figuras ya existentes en BD)
  const handleSaveEdit = async () => {
    if (!editingId) return;

    const polygonRef = polygonRefs.current[editingId] as any;
    const polylineRef = polylineRefs.current[editingId] as any;
    const circleRef = circleRefs.current[editingId] as any;
    
    if (polygonRef?.editing) polygonRef.editing.disable();
    else if (polylineRef?.editing) polylineRef.editing.disable();
    else if (circleRef?.editing) circleRef.editing.disable();

    await new Promise((resolve) => setTimeout(resolve, 0));

    const name = editingName.trim();
    if (!name) return;

    let payload = null;

    const polygon = polygonRefs.current[editingId];
    const polyline = polylineRefs.current[editingId];
    const circle = circleRefs.current[editingId];

    if (polygon && polygon.getLatLngs) {
      const latlngs = polygon.getLatLngs()[0] as LatLng[];
      const coords = latlngs.map((latlng: LatLng) => [latlng.lat, latlng.lng]);
      if (coords.length > 2) {
        const xs = coords.map((p: number[]) => p[1]);
        const ys = coords.map((p: number[]) => p[0]);
        const bounds = {
          min_x: Math.min(...xs),
          min_y: Math.min(...ys),
          max_x: Math.max(...xs),
          max_y: Math.max(...ys),
          cen_x: xs.reduce((a: number, b: number) => a + b, 0) / xs.length,
          cen_y: ys.reduce((a: number, b: number) => a + b, 0) / ys.length,
        };
        const points = coords.map((coord) => ({ x: coord[1], y: coord[0], r: 50 }));
        payload = { name, bounds, points, type: "geofence", color: editingColor, category: editingCategory };
      }
    } else if (polyline && polyline.getLatLngs) {
      const latlngs = polyline.getLatLngs() as LatLng[];
      const coords = latlngs.map((latlng: LatLng) => [latlng.lat, latlng.lng]);
      if (coords.length > 1) {
        const xs = coords.map((p: number[]) => p[1]);
        const ys = coords.map((p: number[]) => p[0]);
        const bounds = {
          min_x: Math.min(...xs),
          min_y: Math.min(...ys),
          max_x: Math.max(...xs),
          max_y: Math.max(...ys),
          cen_x: xs.reduce((a: number, b: number) => a + b, 0) / xs.length,
          cen_y: ys.reduce((a: number, b: number) => a + b, 0) / ys.length,
        };
        // Usar el grosor editable para r
        const points = coords.map((coord) => ({ x: coord[1], y: coord[0], r: editingPolylineWeight }));
        payload = { name, bounds, points, type: "polyline", color: editingColor, category: editingCategory};
      }
    } else if (circle && circle.getLatLng && circle.getRadius) {
      const center = [circle.getLatLng().lat, circle.getLatLng().lng];
      const radius = circle.getRadius();
      const bounds = {
        min_x: center[1] - radius,
        min_y: center[0] - radius,
        max_x: center[1] + radius,
        max_y: center[0] + radius,
        cen_x: center[1],
        cen_y: center[0],
      };
      const points = [
        { x: center[1], y: center[0], r: radius },
        { x: center[1] + radius / 111320, y: center[0], r: radius }
      ];
      payload = { name, bounds, points, type: "circle", color: editingColor, category: editingCategory  };
    }

    if (!payload) {
      setSaveMessage("Error: No se pudo obtener la geometría editada.");
      return;
    }

    try {
      setSaving(true);
      await handleFormSubmit({
        isEdit: true,
        isPatch: true,
        endpoint: "geofence",
        id: editingId,
        data: payload,
        setLoadingGlobal,
      });
      setSaveMessage("Edición guardada.");
      setEditingId(null);
      setEditingName("");
      setEditingCategory("");
      if (typeof refetchGeofence === 'function') refetchGeofence();
    } catch (e) {
      console.error(e);
      setSaveMessage("Error al editar.");
    } finally {
      setSaving(false);
    }
  };

  const FormularioFlotante = (
    <div style={{ position: 'fixed', top: 24, right: 24, zIndex: 50, minWidth: 320, maxHeight: '85vh', overflowY: 'auto' }} className="flex flex-col gap-2 p-2">
      <button
        className="mb-2 px-2 py-1 bg-blue-700 hover:bg-blue-800 text-white text-xs rounded font-semibold"
        onClick={() => setShowManualModal(true)}
      >
        Crear geocerca ingresando coordenadas
      </button>
      {showManualModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-zinc-900 rounded-lg p-6 w-[350px] shadow-lg relative">
            <button
              className="absolute top-2 right-2 text-zinc-400 hover:text-red-500"
              onClick={() => setShowManualModal(false)}
            >Cerrar</button>
            <div className="mb-2 text-white text-sm font-semibold">Crear Figura</div>
            <div className="mb-2">
              <select
                className="w-full mb-2 px-2 py-1 rounded bg-zinc-800 text-white border border-zinc-600 text-xs"
                value={manualType}
                onChange={e => setManualType(e.target.value as 'geocerca' | 'círculo' | 'polilínea')}
              >
                <option value="geocerca">Geocerca</option>
                <option value="polilínea">Polilínea</option>
                <option value="círculo">Círculo</option>
              </select>
              <input
                type="text"
                className="w-full px-2 py-1 rounded bg-zinc-800 text-white border border-zinc-600 text-xs mb-2"
                value={manualName}
                onChange={e => setManualName(e.target.value)}
                placeholder="Nombre de la figura"
              />
              <input
                type="text"
                className="w-full px-2 py-1 rounded bg-zinc-800 text-white border border-zinc-600 text-xs mb-2"
                value={manualCategory}
                onChange={e => setManualCategory(e.target.value)}
                placeholder="Categoría"
              />
              {manualType === 'círculo' ? (
                <>
                  <input
                    type="text"
                    className="w-full px-2 py-1 rounded bg-zinc-800 text-white border border-zinc-600 text-xs mb-2"
                    value={manualCircleCenter}
                    onChange={e => setManualCircleCenter(e.target.value)}
                    placeholder="Centro: lat,lng"
                  />
                  <input
                    type="number"
                    className="w-full px-2 py-1 rounded bg-zinc-800 text-white border border-zinc-600 text-xs mb-2"
                    value={manualCircleRadius}
                    onChange={e => setManualCircleRadius(e.target.value)}
                    placeholder="Radio (metros)"
                    min={1}
                  />
                </>
              ) : (
                <textarea
                  className="w-full h-28 px-2 py-1 rounded bg-zinc-800 text-white border border-zinc-600 text-xs"
                  value={manualCoords}
                  onChange={e => setManualCoords(e.target.value)}
                  placeholder={"Ingresa una coordenada por línea:\nlat,lng\nlat,lng\nEjemplo:\n-12.123456,-76.123456"}
                />
              )}
            </div>
            {manualError && <div className="text-xs text-red-500 mb-2">{manualError}</div>}
            <button
              className="w-full px-2 py-1 bg-green-600 hover:bg-green-700 text-white text-xs rounded font-semibold"
              onClick={handleAddManualGeofence}
            >
              Agregar figura
            </button>
          </div>
        </div>
      )}
      {pendingShapes.map((shape) => (
         <div key={shape.tempId} className="bg-black/85 rounded-xl shadow-lg p-3 border border-zinc-700 fade-in">
            <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${shape.type === 'geocerca' ? 'bg-blue-500' : shape.type === 'círculo' ? 'bg-purple-500' : 'bg-yellow-500'}`}></span>
                    <span className="text-white text-xs font-bold uppercase">Nueva {shape.type}</span>
                </div>
                <button 
                    onClick={() => handleRemovePending(shape.tempId)} 
                    className="text-zinc-400 hover:text-red-500 transition-colors"
                    title="Cancelar"
                >
                    Eliminar
                </button>
            </div>
            
            <div className="flex flex-col gap-2">
                <div>
                   <input
                     type="text"
                     className="w-full px-2 py-1 rounded bg-zinc-800 text-white border border-zinc-600 text-xs focus:border-blue-500 outline-none"
                     value={shape.name}
                     onChange={e => {
                        const val = e.target.value;
                        setPendingShapes(prev => prev.map(s => s.tempId === shape.tempId ? {...s, name: val} : s));
                     }}
                     placeholder="Nombre de la figura..."
                   />
                   <input
                    type="text"
                    className="w-full mt-2 px-2 py-1 rounded bg-zinc-800 text-white border border-zinc-600 text-xs focus:border-blue-500 outline-none"
                    value={shape.category}
                    onChange={e => {
                        const val = e.target.value;
                        setPendingShapes(prev => prev.map(s => s.tempId === shape.tempId ? {...s, category: val} : s));
                    }}
                    placeholder="Categoría..."
                   />
                </div>
                <button
                  onClick={() => handleSaveSpecificShape(shape.tempId)}
                  disabled={saving}
                  className={`w-full flex items-center justify-center gap-2 px-2 py-1 text-xs text-white rounded-md transition-colors font-medium cursor-pointer ${
                    saving ? "bg-zinc-700 cursor-wait" : "bg-green-600 hover:bg-green-700"
                  }`}
                >
                  {saving ? <Loader className="size-3 animate-spin"/> : <span>Guardar</span>}
                </button>
            </div>
         </div>
      ))}

      {editingId && (
        <div className="bg-black/85 rounded-xl shadow-lg p-4 border-l-4 border-blue-600">
          <div className="flex justify-between items-center mb-2">
            <div className="mb-2 text-white text-sm font-semibold">Editando Figura:</div>
            <button
              onClick={() => {
                const polygonRef = polygonRefs.current[editingId] as any;
                const polylineRef = polylineRefs.current[editingId] as any;
                const circleRef = circleRefs.current[editingId] as any;
                if (polygonRef?.editing) polygonRef.editing.disable();
                else if (polylineRef?.editing) polylineRef.editing.disable();
                else if (circleRef?.editing) circleRef.editing.disable();
                setEditingId(null);
                setEditingName("");
                setEditingCategory("");
                setSaveMessage(null);
              }}
              className="text-zinc-400 hover:text-red-500 transition-colors"
              title="Cancelar"
            >
              Eliminar
            </button>
          </div>
           <div className="mb-2">
             {(() => {
                const geo = Array.isArray(geofenceData) ? geofenceData.find((g: any) => g.id === editingId) : null;
                if (!geo) return <div className="text-xs text-yellow-300">Cargando...</div>;
                return (
                  <div className="py-1 px-2 rounded flex items-center gap-2 bg-blue-900/40">
                    <span className="truncate text-white text-xs">{geo.name}</span>
                  </div>
                );
             })()}
           </div>
           
           <div className="mb-2 text-xs text-white flex flex-col gap-2">
             <div>
               <b>Nuevo Nombre:</b>
               <input
                 type="text"
                 className="mt-1 w-full px-2 py-1 rounded bg-zinc-800 text-white border border-zinc-600"
                 value={editingName}
                 onChange={e => setEditingName(e.target.value)}
                 placeholder="Nombre de la figura"
               />
               <input
                  type="text"
                  className="w-full mt-2 px-2 py-1 rounded bg-zinc-800 text-white border border-zinc-600 text-xs"
                  value={editingCategory}
                  onChange={e => setEditingCategory(e.target.value)}
                  placeholder="Categoría"
               />
             </div>
             <div>
               <b>Color: </b>
               <input
                 type="color"
                 className="mt-1 w-6 h-6 p-0 border-none bg-transparent cursor-pointer"
                 value={editingColor}
                 onChange={e => setEditingColor(e.target.value)}
                 title="Color de la figura"
               />
             </div>
             {/* Solo para polilínea: editar grosor */}
             {(() => {
               const geo = Array.isArray(geofenceData) ? geofenceData.find((g: any) => g.id === editingId) : null;
               if (geo && geo.type === 'polyline') {
                 return (
                   <div className="flex justify-center items-center mb-2">
                     <b>Ancho: </b>
                     <input
                       type="number"
                       min={1}
                       max={100}
                       className="mt-1 w-15 px-2 py-1 rounded bg-zinc-800 text-white border border-zinc-600"
                       value={editingPolylineWeight}
                       onChange={e => setEditingPolylineWeight(Number(e.target.value))}
                       placeholder="Grosor de la polilínea"
                     />
                   </div>
                 );
               }
               return null;
             })()}
           </div>

           <button
             onClick={handleSaveEdit}
             disabled={saving}
             className="w-full flex items-center justify-center gap-2 px-2 py-1 text-xs text-white rounded-md transition-colors font-medium bg-blue-600 hover:bg-blue-700 mb-2"
           >
             {saving ? <Loader className="size-3 animate-spin" /> : <span>Guardar Cambios</span>}
           </button>

           <button
             onClick={async () => {
               try {
                 await deleteDataRequest(`geofence/${editingId}`);
                 setEditingId(null);
                 setEditingName("");
                 setEditingCategory("");
                 setSaveMessage("Geocerca eliminada exitosamente.");
                 if (typeof refetchGeofence === 'function') refetchGeofence();
               } catch (error) {
                 setSaveMessage("Error al eliminar.");
                 console.error(error);
               }
             }}
             className="w-full flex items-center justify-center gap-2 px-2 py-1 text-xs text-white rounded-md transition-colors font-medium bg-red-600 hover:bg-red-700"
           >
             <span>Eliminar</span>
           </button>
        </div>
      )}

      {saveMessage && (
        <div className={`bg-black/80 p-2 rounded text-xs mt-2 ${saveMessage.includes("exitosamente") || saveMessage.includes("guardada") ? "text-green-400" : "text-red-400"}`}>
          {saveMessage}
        </div>
      )}

      {!editingId && pendingShapes.length === 0 && (
         <div className="bg-black/60 p-2 rounded text-xs text-zinc-400 text-center">
            Usa las herramientas de dibujo para crear geocercas.
         </div>
      )}
    </div>
  );

  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
  const [filters, setFilters] = useState<FilterProps>({
    startDate: format(subDays(new Date(), 1).setHours(0, 0, 0, 0), "yyyy-MM-dd'T'HH:mm"),
    endDate: format(new Date().setHours(0, 0, 0, 0), "yyyy-MM-dd'T'HH:mm"),
    unit: "all",
    compareField: "caudalFlow",
    min: 60,
    max: 100,
  });
  const [allRoutes, setAllRoutes] = useState<TruckRoutes[]>([]);
  const [truckList, setTruckList] = useState<string[]>([]);
  const showTruckType = "all";
  const showRoutes = false;
  const showAnalytics = false;
  const showHeatmap = false;
  
  const [tempCompareValues, setTempCompareValues] = useState({
    min: 25,
    medium: 60,
    max: 80,
  });

  const [appliedCompareValues, setAppliedCompareValues] = useState({
    min: 25,
    medium: 60,
    max: 80,
  });

  const {
    data = [],
    refetch,
    isFetching,
  } = useFetchData<IGeofenceTrackingData[]>(
    "truck-historical-bd",
    "tracing",
    `startDate=${new Date(
        filters.startDate
      ).getTime()}&endDate=${new Date(filters.endDate).getTime()}${
        filters.compareField === "speed"
          ? `&minSpeed=${filters.min}&maxSpeed=${filters.max}`
          : `&minCaudal=${filters.min}&maxCaudal=${filters.max}`
    }`
  );

  // Generar datos para el heatmap
  const heatmapData = useMemo(() => {
    if (data.length === 0) return [];
   
    return data
      .filter((truck) => filters.unit === "all" || truck.unit === filters.unit)
      .filter((truck) => truck.x !== 0 && truck.y !== 0)
      .map((point) => {
        const fieldValue = point[filters.compareField as keyof IGeofenceTrackingData] as number;
        const { min, medium, max } = appliedCompareValues;
        
        // Normalizar el valor entre 0 y 1 basado en los rangos
        let normalizedValue: number;
        
        if (filters.compareField === "caudalFlow") {
          // Para caudal: valores bajos = bueno (hacia 0), valores altos = malo (hacia 1)
          if (fieldValue <= min) {
            normalizedValue = 0.0;  // Verde (bueno - caudal bajo es BUENO)
          } else if (fieldValue <= medium) {
            normalizedValue = 0.3;  // Amarillo 
          } else if (fieldValue <= max) {
            normalizedValue = 0.7;  // Naranja
          } else {
            normalizedValue = 1.0;  // Rojo (malo - caudal alto es MALO)
          }
        } else {
          // Para velocidad: valores bajos = malo (hacia 1), valores altos = bueno (hacia 0)
          if (fieldValue <= min) {
            normalizedValue = 1.0;  // Rojo (malo - muy lento)
          } else if (fieldValue <= medium) {
            normalizedValue = 0.7;  // Naranja
          } else if (fieldValue <= max) {
            normalizedValue = 0.3;  // Amarillo  
          } else {
            normalizedValue = 0.0;  // Verde (bueno - rápido)
          }
        }
        
        // Usar el valor normalizado como intensidad
        return [point.y, point.x, normalizedValue] as [number, number, number];
    });
  }, [data, filters.compareField, filters.unit, appliedCompareValues]);

  const _onCreated = (e: any) => {
    const layer = e.layer;
    const leafletId = layer._leaflet_id;
    const tempId = Date.now().toString() + Math.random().toString().slice(2, 6);

    let newShape: PendingShape | null = null;

    if (e.layerType === "polygon") {
      const latlngs = e.layer.getLatLngs()[0] as LatLng[];
      const coords = latlngs.map((latlng: LatLng): [number, number] => [
        latlng.lat,
        latlng.lng,
      ]);
      newShape = { tempId, type: 'geocerca', leafletId, data: coords, layer, name: '', category: '' };
    }
    else if (e.layerType === "polyline") {
      const latlngs = e.layer.getLatLngs() as LatLng[];
      const coords = latlngs.map((latlng: LatLng): [number, number] => [
        latlng.lat,
        latlng.lng,
      ]);
      newShape = { tempId, type: 'polilínea', leafletId, data: coords, layer, name: '', category: '' };
    }
    else if (e.layerType === "circle") {
      const center = [e.layer.getLatLng().lat, e.layer.getLatLng().lng] as [number, number];
      const radius = e.layer.getRadius();
      newShape = { tempId, type: 'círculo', leafletId, data: {center, radius}, layer, name: '', category: '' };
    }

    if (newShape) {
        setPendingShapes(prev => [...prev, newShape!]);
    }
  };

  const _onEdited = (e: any) => {
    e.layers.eachLayer((layer: any) => {
        const id = layer._leaflet_id;
        
        // Buscar si es una figura pendiente
        setPendingShapes(prev => prev.map(shape => {
            if (shape.leafletId === id) {
                // Actualizar data según tipo
                let newData = shape.data;
                if (layer instanceof L.Polygon) {
                    const latlngs = layer.getLatLngs()[0] as LatLng[];
                    newData = latlngs.map(l => [l.lat, l.lng]);
                } else if (layer instanceof L.Polyline && !(layer instanceof L.Polygon)) {
                    const latlngs = layer.getLatLngs() as LatLng[];
                    newData = latlngs.map(l => [l.lat, l.lng]);
                } else if (layer instanceof L.Circle) {
                    newData = {
                        center: [layer.getLatLng().lat, layer.getLatLng().lng],
                        radius: layer.getRadius()
                    };
                }
                return { ...shape, data: newData };
            }
            return shape;
        }));
    });
  };

  const _onDeleted = useCallback((e: any) => {
    e.layers.eachLayer(async (layer: any) => {
      // 1. Verificar si era una figura pendiente
      const pending = pendingShapes.find(p => p.leafletId === layer._leaflet_id);
      if (pending) {
          setPendingShapes(prev => prev.filter(p => p.tempId !== pending.tempId));
          return;
      }

      if (layer.options && layer.options.id) {
          try {
            await deleteDataRequest(`geofence/${layer.options.id}`);
          } catch (error) {
            console.error("Error deleting geofence:", error);
          }
      }
    });
  }, [pendingShapes]);

  const applyRangeChanges = useCallback(() => {
    setAppliedCompareValues({ ...tempCompareValues });
  }, [tempCompareValues]);

  const fetchTruckList = useCallback(async () => {
    try {
      const response = await axios.get<IGeofenceDescription[]>(
        `${baseUrl}/api/wialon/units`
      );
      setTruckList(response.data.map((truck: IGeofenceDescription) => truck.nm));
      console.log(response.data);
    } catch (error) {
      console.error("Error fetching truck tracking data:", error);
      setTruckList([]);
    }
  }, [baseUrl]);

  const fetchRoutes = useCallback(async () => {
    try {
      const response = await axios.get<TruckRoutes[]>(
        `${baseUrl}/api/wialon/geofences`
      );
      const allRoutesData = response.data || [];
      setAllRoutes(allRoutesData);
    } catch (error) {
      console.error("Error fetching routes:", error);
      setAllRoutes([]);
    }
  }, [baseUrl]);

  useEffect(() => {
    fetchTruckList();
  }, [fetchTruckList]);

  useEffect(() => {
    fetchRoutes();
  }, [fetchRoutes]);

  const truckLines = useMemo(() => {
    if (data.length === 0) return [];
    const validPoints = data
      .filter((truck) => truck.x !== 0 && truck.y !== 0)
      .filter((truck) => filters.unit === "all" || truck.unit === filters.unit)
      .map((truck) => [truck.y, truck.x] as [number, number]);

    return validPoints;
  }, [data, filters.unit]);

    const mapConfig = useMemo(
    () => ({
      centerLat: -15.149966,
      centerLng: -75.068906,
      imageUrl: "./bayovar-actualizada_v3.png",
      imageScale: 2,
      zoom: 14.5,
    }),
    []
  );

  const trackingLine = useMemo(() => {
    if (truckLines.length < 2) return null;
    let validPoints = data.filter(
      (truck) => filters.unit === "all" || truck.unit === filters.unit
    ).filter(
      (truck) => truck.x !== 0 && truck.y !== 0
    );
    if (showTruckType !== "all") {
      // console.log("Filtrando full", validPoints.map((truck) => truck.loadStatus));
      validPoints = validPoints.filter(
        (truck) => truck.loadStatus === showTruckType
      );
    }
    if (validPoints.length < 2) return null;
    const getColor = (value: number) => {
      const { min, medium, max } = appliedCompareValues;

      if (filters.compareField === "caudalFlow") {
        if (value <= min) {
          return "#00FF00";
        } else if (value <= medium) {
          return "#FFFF00";
        } else if (value <= max) {
          return "#FF8000";
        } else {
          return "#FF0000";
        }
      } else {
        if (value <= min) {
          return "#FF0000";
        } else if (value <= medium) {
          return "#FFFF00";
        } else if (value <= max) {
          return "#00FF00";
        } else {
          return "#00FF00";
        }
      }
    };

    const pointMarkers = validPoints.map((point, index) => {
      const fieldValue = point[
        filters.compareField as keyof IGeofenceTrackingData
      ] as number;
      const color = getColor(fieldValue);

      return (
        <CircleMarker
          key={`point-${index}-${filters.compareField}-${fieldValue}-${color}`}
          center={[point.y, point.x]}
          radius={5}
          fillColor={color}
          color="#00000050"
          weight={1}
          opacity={1}
          fillOpacity={1}
        >
          <Tooltip permanent={false} direction="top" offset={[0, -10]}>
            <div className="text-xs text-left">
              <div>
                <strong>Unidad:</strong> {point.unit}
              </div>
              <div>
                <strong>Velocidad:</strong> {point.speed} km/h
              </div>
              <div>
                <strong>Caudal:</strong> {point.caudalFlow} gal/h
              </div>
              <div>
                <strong>Coordenadas:</strong> {point.y.toFixed(6)},{" "}
                {point.x.toFixed(6)}
              </div>
              <div>
                <strong>Estado:</strong>{" "}
                {point.loadStatus === "full" ? "Viaje Lleno" : "Viaje Vacío"}
              </div>
              <div>
                <strong>Fecha:</strong>{" "}
                {format(new Date(point.datetime), "dd-MM-yyyy, HH:mm")}
              </div>
            </div>
          </Tooltip>
        </CircleMarker>
      );
    });

    return <>{pointMarkers}</>;
  }, [
    truckLines,
    data,
    appliedCompareValues,
    showTruckType,
    filters.unit,
    filters.compareField
  ]);

  // Memoizar el componente del mapa
  const MapaCamiones = useMemo(() => {
    const { centerLat, centerLng, zoom } = mapConfig;
    const center: [number, number] = [centerLat, centerLng];

    return (
      <div className="h-full w-full">
        <MapContainer
          center={center}
          zoom={zoom}
          style={{ height: "100%", width: "100%" }}
          className="z-0"
          attributionControl={false}
        >
          <LayersControl position="bottomright">
            <LayersControl.BaseLayer checked name="Vista Satelital">
              <TileLayer
                attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
            </LayersControl.BaseLayer>
          </LayersControl>
          {showRoutes && 
            <RouteElements allRoutes={allRoutes}
          />}

          {showHeatmap ?
            <HeatmapLayer
              fitBoundsOnLoad
              fitBoundsOnUpdate
              points={transformHeatmapData(heatmapData)}
              longitudeExtractor={(point: HeatmapPoint) => point.lng}
              latitudeExtractor={(point: HeatmapPoint) => point.lat}
              intensityExtractor={(point: HeatmapPoint) => point.intensity}
              gradient={{
                0.0: '#00FF00',  // Verde para valores buenos
                0.3: '#FFFF00',  // Amarillo para valores medios
                0.7: '#FF8000',  // Naranja para valores regulares
                1.0: '#FF0000'   // Rojo para valores malos
              }}
              radius={15}
              blur={10}
              maxZoom={17}
              max={1.0}
              minOpacity={0.6}
            />:
            trackingLine
          }

          <FeatureGroup>
            {/* Mostrar geocercas de la data obtenida */}
            {Array.isArray(geofenceData) && geofenceData.map((geo: any, idx: number) => {
              if (Array.isArray(geo.points) && geo.points.length > 1) {
                // Usar color visual solo si está editando esta figura
                const isEditing = editingId === geo.id;
                // Color fijo para resaltar figura en edición
                const color = isEditing ? editingColor : (geo.color || (geo.type === 'circle' ? 'purple' : geo.type === 'polyline' ? '#FFDB58' : 'blue'));
                const fillColor = isEditing ? editingColor : (geo.color || (geo.type === 'circle' ? 'violet' : geo.type === 'polyline' ? '#FFDB58' : 'cyan'));
                // Determinar grosor de la polilínea
                let polylineWeight = 20;
                if (geo.type === 'polyline' && Array.isArray(geo.points) && geo.points.length > 0) {
                  // Si está en edición, usar el grosor editable, sino usar el guardado
                  polylineWeight = isEditing ? editingPolylineWeight : (geo.points[0].r || 20);
                }
                if (geo.type === 'circle' && geo.points.length === 2) {
                  const center: [number, number] = [geo.points[0].y, geo.points[0].x];
                  const radius = geo.points[0].r;
                  const disableClick = !!editingId && editingId !== geo.id;
                  return (
                    <Circle
                      key={geo.id || idx}
                      center={center}
                      radius={radius}
                      pathOptions={{ color, fillColor, fillOpacity: 0.3, id: geo.id } as any}
                      ref={(ref) => {
                        if (ref) circleRefs.current[geo.id] = ref;
                      }}
                      eventHandlers={{
                        click: (e) => {
                          if (disableClick) {
                            e.originalEvent.preventDefault();
                            e.originalEvent.stopPropagation();
                            return;
                          }
                          setEditingId(geo.id || null);
                          setEditingName(geo.name || "");
                          setEditingColor(geo.color || '#1976d2');
                          const circle = circleRefs.current[geo.id] as any;
                          if (circle?.editing) {
                            circle.editing.enable();
                          }
                        }
                      }}
                    >
                      <Tooltip direction="top" offset={[0, -10]}>
                        <div style={{ minWidth: 120 }}>
                          <div><b>{geo.name}</b></div>
                        </div>
                      </Tooltip>
                    </Circle>
                  );
                } else if (geo.type === 'polyline') {
                  const coords = geo.points.map((p: any) => [p.y, p.x]);
                  const disableClick = !!editingId && editingId !== geo.id;
                  return (
                    <Polyline
                      key={geo.id || idx}
                      positions={coords}
                      pathOptions={{ color, weight: polylineWeight, fillOpacity: 0.3, opacity: 0.7, id: geo.id } as any}
                      ref={(ref) => {
                        if (ref) polylineRefs.current[geo.id] = ref;
                      }}
                      eventHandlers={{
                        click: (e) => {
                          if (disableClick) {
                            e.originalEvent.preventDefault();
                            e.originalEvent.stopPropagation();
                            return;
                          }
                          setEditingId(geo.id || null);
                          setEditingName(geo.name || "");
                          setEditingColor(geo.color || '#1976d2');
                          setEditingPolylineWeight(polylineWeight);
                          const polyline = polylineRefs.current[geo.id] as any;
                          if (polyline?.editing) {
                            polyline.editing.enable();
                          }
                        }
                      }}
                    >
                      <Tooltip direction="top" offset={[0, -10]}>
                        <div style={{ minWidth: 120 }}>
                          <div><b>{geo.name}</b></div>
                        </div>
                      </Tooltip>
                    </Polyline>
                  );
                } else {
                  const coords = geo.points.map((p: any) => [p.y, p.x]);
                  const disableClick = !!editingId && editingId !== geo.id;
                  return (
                    <Polygon
                      key={geo.id || idx}
                      positions={coords}
                      pathOptions={{ color, fillColor, fillOpacity: 0.3, id: geo.id } as any}
                      ref={(ref) => {
                        if (ref) polygonRefs.current[geo.id] = ref;
                      }}
                      eventHandlers={{
                        click: (e) => {
                          if (disableClick) {
                            e.originalEvent.preventDefault();
                            e.originalEvent.stopPropagation();
                            return;
                          }
                          setEditingId(geo.id || null);
                          setEditingName(geo.name || "");
                          setEditingColor(geo.color || '#1976d2');
                          const polygon = polygonRefs.current[geo.id] as any;
                          if (polygon?.editing) {
                            polygon.editing.enable();
                          }
                        }
                      }}
                    >
                      <Tooltip direction="top" offset={[0, -10]}>
                        <div style={{ minWidth: 120 }}>
                          <div><b>{geo.name}</b></div>
                        </div>
                      </Tooltip>
                    </Polygon>
                  );
                }
              }
              return null;
            })}
            <EditControl
              position="bottomright"
              draw={{
                rectangle: false,
                circle: {
                  shapeOptions: {
                    color: "purple",
                    fillColor: "purple",
                    fillOpacity: 0.3,
                  },
                },
                circlemarker: false,
                marker: false,
                polyline: {
                  shapeOptions: {
                    color: "#FFDB58",
                    weight: 20,
                    fillOpacity: 0.3,
                  },
                },
                polygon: {
                  shapeOptions: {
                    color: "blue",
                    fillColor: "blue",
                    fillOpacity: 0.3,
                  },
                },
              }}
              edit={{ remove: true }}
              onCreated={_onCreated}
              onEdited={_onEdited}
              onDeleted={_onDeleted}
            />
          </FeatureGroup>
        </MapContainer>
      </div>
    );
  }, [mapConfig, trackingLine, showRoutes, allRoutes, heatmapData, showHeatmap, editingId, geofenceData, _onDeleted]); 

  const pointCount = data.filter(
    (truck) => truck.x !== 0 && truck.y !== 0 && (filters.unit === "all" || truck.unit === filters.unit)
  ).length;

  return (
    <>
      {FormularioFlotante}
      <div className="h-full w-full flex flex-row">
      <div className="h-full flex-1 relative">
        <div className="absolute top-3 left-12 bg-black/85 rounded-xl shadow-lg p-3 z-10 max-w-[250px]">
          <div className="flex justify-between gap-2">
            <div className="rounded-[8px] py-1 px-2 font-semibold text-xs leading-4 text-blue-400 mb-2 text-left">
              Búsqueda |{" "}
              <span className="text-blue-400">{pointCount} Puntos</span>
            </div>
          </div>
          <Formik
            initialValues={{
              startDate: filters.startDate,
              endDate: filters.endDate,
              compareField: "caudalFlow",
              min: 60,
              max: 100,
              trama: "",
            }}
            validationSchema={Yup.object({
              startDate: Yup.string().required("Campo requerido"),
              endDate: Yup.string()
                .required("Campo requerido")
                .test(
                  "is-greater",
                  "La fecha de fin debe ser mayor que la fecha de inicio",
                  function (value) {
                    const { startDate } = this.parent;
                    return new Date(value) > new Date(startDate);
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
                  "max-3-days",
                  "El rango máximo permitido es de 3 días",
                  function (value) {
                    const { startDate } = this.parent;
                    const start = new Date(startDate);
                    const end = new Date(value);
                    const diffTime = Math.abs(end.getTime() - start.getTime());
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    return diffDays <= 3;
                  }
                ),
              compareField: Yup.string().required("Campo requerido"),
              min: Yup.number().min(0, "Mínimo 0").required("Campo requerido"),
              max: Yup.number().min(0, "Mínimo 0").required("Campo requerido"),
            })}
            onSubmit={(values) => {
              setFilters({...values, unit: filters.unit});
              refetch();
            }}
          >
            {({ setFieldValue }) => (
              <Form>
                <div className="flex flex-col gap-2 pl-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-zinc-300 text-left text-xs font-medium">
                      Fecha y hora de inicio:
                    </label>
                    <Field
                      type="datetime-local"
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
                      Fecha y hora de fin:
                    </label>
                    <Field
                      type="datetime-local"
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
                      Seleccione Campo a comparar
                    </label>
                    <Field
                      as="select"
                      name="compareField"
                      className="bg-black px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                      disabled={isFetching}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                        const value = e.target.value;
                        setFieldValue("compareField", value);

                        if (value === "speed") {
                          setFieldValue("min", 30);
                          setFieldValue("max", 50);
                          setTempCompareValues((prev) => ({
                            ...prev,
                            min: 30,
                            medium: 40,
                            max: 50,
                          }));
                        } else {
                          setFieldValue("min", 60);
                          setFieldValue("max", 100);
                          setTempCompareValues((prev) => ({
                            ...prev,
                            min: 60,
                            medium: 80,
                            max: 100,
                          }));
                        }
                      }}
                    >
                      <option value="speed">Velocidad</option>
                      <option value="caudalFlow">Caudal</option>
                    </Field>
                    <ErrorMessage
                      name="compareField"
                      component="p"
                      className="text-red-500 text-xs text-left"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-zinc-300 text-left text-xs font-medium">
                        Mín:
                      </label>
                      <Field
                        type="number"
                        name="min"
                        className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                        disabled={isFetching}
                      />
                      <ErrorMessage
                        name="min"
                        component="p"
                        className="text-red-500 text-xs text-left"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-zinc-300 text-left text-xs font-medium">
                        Máx:
                      </label>
                      <Field
                        type="number"
                        name="max"
                        className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                        disabled={isFetching}
                      />
                      <ErrorMessage
                        name="max"
                        component="p"
                        className="text-red-500 text-xs text-left"
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col">
                    <button
                      type="submit"
                      disabled={isFetching}
                      className={`w-full flex items-center justify-center gap-2 px-2 py-1 text-xs text-white rounded-md transition-colors font-medium cursor-pointer ${
                        isFetching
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
                  </div>

                  <div className="mt-2 bg-zinc-800/50 rounded-lg w-full">
                    <label className="block w-full text-zinc-300 text-left text-xs font-medium">
                      Unidad (Truck):
                    </label>
                    <select
                      className="w-full bg-black px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                      value={filters.unit}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                        setFilters((values) => ({
                          ...values,
                          unit: e.target.value,
                        }))
                      }
                    >
                      <option value="all">Todas las unidades</option>
                      {truckList.map((truck, i) => (
                        <option key={i} value={truck}>
                          {truck}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1">
                        {filters.compareField === "caudalFlow" ? (
                          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        ) : (
                          <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                        )}
                        <label className="text-zinc-300 text-xs font-medium">
                          Mín
                        </label>
                      </div>
                      <input
                        type="number"
                        value={tempCompareValues.min}
                        onChange={(e) =>
                          setTempCompareValues({
                            ...tempCompareValues,
                            min: Number(e.target.value),
                          })
                        }
                        className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-transparent border border-zinc-700 text-zinc-100 disabled:opacity-50"
                        disabled={isFetching}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                        <label className="text-zinc-300 text-xs font-medium">
                          Med
                        </label>
                      </div>
                      <input
                        type="number"
                        value={tempCompareValues.medium}
                        onChange={(e) =>
                          setTempCompareValues({
                            ...tempCompareValues,
                            medium: Number(e.target.value),
                          })
                        }
                        className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-transparent border border-zinc-700 text-zinc-100 disabled:opacity-50"
                        disabled={isFetching}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1">
                        {filters.compareField === "caudalFlow" ? (
                          <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                        ) : (
                          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        )}
                        <label className="text-zinc-300 text-xs font-medium">
                          Máx
                        </label>
                      </div>
                      <input
                        type="number"
                        value={tempCompareValues.max}
                        onChange={(e) =>
                          setTempCompareValues({
                            ...tempCompareValues,
                            max: Number(e.target.value),
                          })
                        }
                        className="px-2 py-0 h-6 text-xs rounded-md focus:border-blue-500 bg-zinc-30 border border-zinc-700 text-zinc-100 disabled:opacity-50"
                        disabled={isFetching}
                      />
                    </div>
                  </div>
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={applyRangeChanges}
                      className="w-full px-2 py-1 text-xs bg-[#10B981] text-white rounded-md hover:bg-[#10B981]/80 transition-colors font-medium cursor-pointer"
                    >
                      ✅ Aplicar Cambios de Rangos
                    </button>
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
            )}
          </Formik>
        </div>
        {MapaCamiones}
      </div>
      <div className={clsx(`bg-white flex-1 transition-all duration-1000 ease-linear ${showAnalytics ? 'max-w-full' : 'max-w-0'} `)}>
        <GraphicTruck
          startDate={filters.startDate}
          endDate={filters.endDate}
        />
      </div>
    </div>
    </>
  );
};

// Estilos CSS para los tooltips de rutas
const routeTooltipStyles = `
  .route-tooltip {
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
    margin: 0 !important;
    padding: 0 !important;
  }
   
  .route-tooltip .leaflet-tooltip-content {
    background: transparent !important;
    border: none !important;
    margin: 0 !important;
    padding: 0 !important;
  }
   
  .route-tooltip::before {
    display: none !important;
  }
`;

// ⭐ Inyectar estilos si no existen
if (!document.querySelector("#route-tooltip-styles")) {
  const styleSheet = document.createElement("style");
  styleSheet.id = "route-tooltip-styles";
  styleSheet.textContent = routeTooltipStyles;
  document.head.appendChild(styleSheet);
}

export default ReportByGeofence;