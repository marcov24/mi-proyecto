/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { format } from "date-fns";
import { GiMineTruck } from "react-icons/gi";
import { IoMap } from "react-icons/io5";
import type { TripSelection } from '../../utils/types';

interface CyclePanelProps {
  cyclesByUnit: Record<string, any[]>;
  expandedUnits: Record<string, boolean>;
  selectedTrip: TripSelection | null;
  onToggleUnit: (unit: string) => void;
  onTripSelection: (trip: any, tripIndex: number) => void;
}

export const CyclePanel: React.FC<CyclePanelProps> = ({
  cyclesByUnit,
  expandedUnits,
  selectedTrip,
  onToggleUnit,
  onTripSelection,
}) => {
  return (
    <div className="flex flex-col w-[220px] max-h-[450px] p-2">
      <div className="text-blue-400 font-semibold text-[10px] mb-1">
        Ciclos por Unidad ({Object.keys(cyclesByUnit).length} unds)
      </div>

      <div className="overflow-y-auto h-auto pr-1">
        {Object.keys(cyclesByUnit).length === 0 ? (
          <div className="text-zinc-400 text-[9px] text-center py-2">
            Sin datos de ciclos
          </div>
        ) : (
          Object.entries(cyclesByUnit).map(([unit, cycles]) => (
            <div key={unit} className="mb-2">
              <div
                className="flex items-center justify-between p-1 bg-zinc-800/50 rounded-lg cursor-pointer hover:bg-zinc-700/50 transition-colors"
                onClick={() => onToggleUnit(unit)}
              >
                <div className="flex flex-row items-center gap-1 text-yellow-400 font-semibold text-[9px]">
                  <GiMineTruck size={12} /> {unit} ({cycles.length})
                </div>
                <div className={`text-yellow-400 transition-transform text-[8px] ${expandedUnits[unit] ? 'rotate-90' : ''
                  }`}>
                  ▶
                </div>
              </div>

              {expandedUnits[unit] && (
                <div className="mt-1 space-y-1 pl-1">
                  {cycles.map((cycle, index) => {
                    const isSelected = selectedTrip &&
                      selectedTrip.unit === cycle.truck &&
                      selectedTrip.startTime === cycle.startTime &&
                      selectedTrip.tripIndex === index + 1;

                    return (
                      <div
                        key={index}
                        className={`rounded-lg p-1 border-l-2 transition-all duration-200 cursor-pointer ${isSelected
                            ? 'bg-blue-600/30 border-blue-400 shadow-sm'
                            : 'bg-zinc-900/50 border-blue-500 hover:bg-zinc-800/70'
                          }`}
                        onClick={() => onTripSelection(cycle, index)}
                      >
                        <div className="grid grid-cols-1 gap-0.5 text-[9px]">
                          <div className="flex justify-between items-center mb-0.5">
                            <div className="flex items-center gap-1">
                              <IoMap size={10} className="text-blue-400" />
                              <span className="text-white font-medium">#{index + 1}</span>
                            </div>
                            {cycle.operator && (
                              <span className="text-yellow-300 text-[8px] px-1 truncate max-w-[80px]">
                                {cycle.operator}
                              </span>
                            )}
                          </div>

                          <div className="flex justify-between">
                            <span className="text-zinc-300">Inicio:</span>
                            <span className="text-green-400">
                              {format(new Date(cycle.startTime), "HH:mm")}
                            </span>
                          </div>

                          <div className="flex justify-between">
                            <span className="text-zinc-300">Fin:</span>
                            <span className="text-red-400">
                              {format(new Date(cycle.endTime), "HH:mm")}
                            </span>
                          </div>

                          {cycle.loadLocation && (
                            <div className="flex justify-between">
                              <span className="text-zinc-300">Carga:</span>
                              <span className="text-blue-300 text-[8px] max-w-[90px] truncate" title={cycle.loadLocation}>
                                {cycle.loadLocation}
                              </span>
                            </div>
                          )}

                          {cycle.dumpLocation && (
                            <div className="flex justify-between">
                              <span className="text-zinc-300">Descarga:</span>
                              <span className="text-orange-300 text-[8px] max-w-[90px] truncate" title={cycle.dumpLocation}>
                                {cycle.dumpLocation}
                              </span>
                            </div>
                          )}

                          {cycle.tonnage && (
                            <div className="flex justify-between">
                              <span className="text-zinc-300">Ton:</span>
                              <span className="text-purple-300 text-[9px]">
                                {cycle.tonnage} t
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};