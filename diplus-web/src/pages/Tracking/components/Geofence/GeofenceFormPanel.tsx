import React from 'react';
import { PiPolygonDuotone } from "react-icons/pi";
import { Loader } from "lucide-react";
import { ImCross } from "react-icons/im";
import { ChromePicker } from 'react-color';
import * as Popover from '@radix-ui/react-popover';
import type { PendingGeofence } from '../../utils/types';

interface GeofenceFormPanelProps {
  pendingGeofences: PendingGeofence[];
  saving: boolean;
  onRemovePendingGeofence: (tempId: string) => void;
  onSaveGeofence: (tempId: string) => void;
  onUpdateGeofence: (tempId: string, updates: Partial<PendingGeofence>) => void;
}

export const GeofenceFormPanel: React.FC<GeofenceFormPanelProps> = ({
  pendingGeofences,
  saving,
  onRemovePendingGeofence,
  onSaveGeofence,
  onUpdateGeofence,
}) => {
  return (
    <div
      className={`absolute bottom-3 left-[210px] bg-black/85 rounded-xl shadow-lg z-10 transition-all duration-500 ease-in-out transform ${pendingGeofences.length > 0
        ? 'opacity-100 translate-x-0 scale-100'
        : 'opacity-0 translate-x-4 scale-95 pointer-events-none'
        }`}
      style={{
        maxWidth: pendingGeofences.length > 0 ? '220px' : '0px',
        width: pendingGeofences.length > 0 ? '220px' : '0px',
        overflow: 'hidden'
      }}
    >
      <div className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between">
          <h3 className="flex flex-row gap-1 items-center justify-center w-full text-white text-sm font-medium">
            <PiPolygonDuotone size={16} color="#FFDB58" /> Crear Geocerca
          </h3>
        </div>

        <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto">
          {pendingGeofences.map((geofence, index) => (
            <div
              key={geofence.tempId}
              className="bg-zinc-800/50 rounded-lg p-2 border border-zinc-700 transition-all duration-300 ease-in-out transform animate-slideInRight hover:bg-zinc-800/70 hover:border-zinc-600"
              style={{
                animationDelay: `${index * 100}ms`,
                animationFillMode: 'both'
              }}
            >
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${geofence.type === 'polygon' ? 'bg-blue-500' : 'bg-yellow-500'}`}></span>
                  <span className="text-white text-xs font-medium">Nueva {geofence.type}</span>
                </div>
                <button
                  onClick={() => onRemovePendingGeofence(geofence.tempId)}
                  className="flex items-center justify-center"
                  title="Cancelar"
                >
                  <ImCross size={12} color='#e71e1e' />
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <input
                  type="text"
                  className="w-full px-1 py-0.5 rounded bg-zinc-800 text-white border border-zinc-600 text-[9px] focus:border-blue-500 outline-none"
                  value={geofence.name}
                  onChange={e => onUpdateGeofence(geofence.tempId, { name: e.target.value })}
                  placeholder="Nombre..."
                />
                <input
                  type="text"
                  className="w-full px-1 py-0.5 rounded bg-zinc-800 text-white border border-zinc-600 text-[9px] focus:border-blue-500 outline-none"
                  value={geofence.category}
                  onChange={e => onUpdateGeofence(geofence.tempId, { category: e.target.value })}
                  placeholder="Categoría..."
                />

                {/* Control de color */}
                <div className="flex items-center gap-2">
                  <label className="text-white text-xs font-medium">Color:</label>
                  <Popover.Root>
                    <Popover.Trigger asChild>
                      <button
                        className="w-8 h-6 rounded border border-zinc-600 shadow-sm hover:border-zinc-400 transition-colors"
                        style={{ backgroundColor: geofence.color }}
                        title="Cambiar color"
                      />
                    </Popover.Trigger>
                    <Popover.Portal>
                      <Popover.Content className="z-[9999] rounded shadow-xl animate-in fade-in zoom-in-95" sideOffset={5}>
                        <div className="bg-zinc-900 p-2 rounded-lg border border-zinc-700">
                          <ChromePicker
                            color={geofence.color}
                            onChange={(color) => onUpdateGeofence(geofence.tempId, { color: color.hex })}
                            disableAlpha={true}
                          />
                        </div>
                        <Popover.Arrow className="fill-zinc-900" />
                      </Popover.Content>
                    </Popover.Portal>
                  </Popover.Root>
                  <span className="text-zinc-400 text-xs uppercase">{geofence.color}</span>
                </div>

                {/* Control de grosor/radio solo para polylines */}
                {geofence.type === 'polyline' && (
                  <div className="flex items-center gap-2">
                    <label className="text-white text-xs font-medium">Grosor:</label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      className="w-16 px-2 py-1 rounded bg-zinc-800 text-white border border-zinc-600 text-xs focus:border-blue-500 outline-none"
                      value={geofence.radius}
                      onChange={e => onUpdateGeofence(geofence.tempId, { radius: parseInt(e.target.value) || 20 })}
                    />
                    <span className="text-zinc-400 text-xs">px</span>
                  </div>
                )}
                <button
                  onClick={() => onSaveGeofence(geofence.tempId)}
                  disabled={saving}
                  className={`w-full flex items-center justify-center gap-2 px-2 py-1 text-xs text-white rounded-md transition-all duration-200 font-medium transform hover:scale-105 active:scale-95 ${saving
                    ? "bg-zinc-700 cursor-wait animate-pulse"
                    : "bg-green-600 hover:bg-green-700 hover:shadow-lg hover:shadow-green-500/25"
                    }`}
                >
                  {saving ? <Loader className="size-3 animate-spin" /> : <span>Guardar</span>}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};