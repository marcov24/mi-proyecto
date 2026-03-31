/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { PiPolygonDuotone } from "react-icons/pi";

interface GeofenceListPanelProps {
  geofenceData: any[];
  selectedGeofenceId: string;
  onFocusGeofence: (geofence: any) => void;
  onSelectGeofence: (id: string) => void;
}

export const GeofenceListPanel: React.FC<GeofenceListPanelProps> = ({
  geofenceData,
  selectedGeofenceId,
  onFocusGeofence,
  onSelectGeofence,
}) => {
  return (
    <div className="absolute bottom-3 left-3 bg-black/85 rounded-xl shadow-lg z-10 w-[200px] max-h-[300px] overflow-hidden transition-all duration-500 ease-in-out transform">
      <div className="flex flex-col gap-1 p-2">
        <div className="flex items-center justify-between">
          <h3 className="flex flex-row gap-1 items-center justify-center w-full text-white text-xs font-medium">
            <PiPolygonDuotone size={14} color="#FFFFFF" /> Geocercas
          </h3>
        </div>

        <div className="flex flex-col gap-2 flex-1">
          {Array.isArray(geofenceData) && geofenceData.length > 0 && (
            <div>
              <div className="overflow-y-auto max-h-[300px] h-[300px] space-y-1">
                {geofenceData.map((geo: any, idx: number) => {
                  const isSelected = geo.id === selectedGeofenceId;

                  return (
                    <div
                      key={geo.id || idx}
                      className={`rounded-lg p-2 border transition-all cursor-pointer ${isSelected
                        ? 'bg-blue-600/80 border-blue-400 shadow-lg'
                        : 'bg-zinc-900/50 border-zinc-700 hover:bg-zinc-800/70'
                        }`}
                      onClick={() => {
                        onSelectGeofence(geo.id);
                        onFocusGeofence(geo);
                      }}
                      title="Clic para seleccionar y enfocar en el mapa"
                    >
                      <div className="flex justify-between items-center">
                        <div className="flex-1 min-w-0">
                          <div className="text-white text-[10px] font-medium truncate">{geo.name}</div>
                          <div className="text-zinc-400 text-[9px] truncate">
                            {geo.category} • {geo.type === 'polygon' ? 'Polígono' : geo.type === 'circle' ? 'Círculo' : 'Línea'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 ml-2 shrink-0">
                          <div
                            className="w-2.5 h-2.5 rounded border border-zinc-600"
                            style={{ backgroundColor: geo.color || '#3B82F6' }}
                            title={`Color: ${geo.color || '#3B82F6'}`}
                          ></div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};