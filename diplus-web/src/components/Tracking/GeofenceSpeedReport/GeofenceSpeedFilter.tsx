/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import Select from "react-select";
import { DateRange } from "react-date-range";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";
import { es } from 'date-fns/locale';
import { parseISO, format } from "date-fns";
import { Search, Loader2, LineChart, Table2, Calendar as CalendarIcon } from "lucide-react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../../components/ui/popover";
import { Button } from "../../../components/ui/button";
import type { FilterProps } from "../../../types/tracking";

interface GeofenceSpeedFilterProps {
  filters: FilterProps;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  setFilters: React.Dispatch<React.SetStateAction<FilterProps>>;
  fetchPaginatedData: () => void;
  isPaginatedFetching: boolean;
  viewMode: 'table' | 'charts';
  setViewMode: React.Dispatch<React.SetStateAction<'table' | 'charts'>>;
  truckList: any[];
  geofenceData: any[];
}

const GeofenceSpeedFilter = ({
  filters,
  handleInputChange,
  setFilters,
  fetchPaginatedData,
  isPaginatedFetching,
  viewMode,
  setViewMode,
  truckList,
  geofenceData
}: GeofenceSpeedFilterProps) => {

  return (
    <div className="bg-white p-3 shadow-sm border-b border-gray-200 flex flex-wrap items-end gap-3 z-10 mb-4 rounded-lg">
      <div className="flex flex-col gap-1 w-auto">
        <label className="text-xs font-semibold text-gray-600">Rango de Fechas</label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant={"outline"}
              className={`w-[240px] justify-start text-left font-normal border-gray-300 h-[30px] rounded px-2 py-1 text-sm ${!filters.startDate && "text-muted-foreground"}`}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {filters.startDate ? (
                filters.endDate ? (
                  <>
                    {format(parseISO(filters.startDate), "dd/MM/yyyy")} -{" "}
                    {format(parseISO(filters.endDate), "dd/MM/yyyy")}
                  </>
                ) : (
                  format(parseISO(filters.startDate), "dd/MM/yyyy")
                )
              ) : (
                <span>Seleccionar fechas</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <DateRange
              onChange={(item: any) => {
                const start = item.selection.startDate;
                const end = item.selection.endDate;
                setFilters((prev) => ({
                  ...prev,
                  startDate: start ? format(start, "yyyy-MM-dd") : prev.startDate,
                  endDate: end ? format(end, "yyyy-MM-dd") : prev.endDate,
                }));
              }}
              moveRangeOnFirstSelection={false}
              months={1}
              ranges={[
                {
                  startDate: filters.startDate ? parseISO(filters.startDate) : new Date(),
                  endDate: filters.endDate ? parseISO(filters.endDate) : new Date(),
                  key: "selection",
                },
              ]}
              locale={es}
              direction="horizontal"
              rangeColors={['#2563eb']}
            />
          </PopoverContent>
        </Popover>
      </div>

      <div className="flex flex-col gap-1 w-48">
        <label className="text-xs font-semibold text-gray-600">Unidad</label>
        <select
          name="unit"
          value={filters.unit}
          onChange={handleInputChange}
          className="border border-gray-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
        >
          <option value="all">Todas las unidades</option>
          {truckList.map((truck) => (
            <option key={truck.nm || truck.unit || truck} value={truck.nm || truck.unit || truck}>{truck.nm || truck.unit || truck}</option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1 w-32">
        <label className="text-xs font-semibold text-gray-600">Estado Carga</label>
        <select
          name="loadStatus"
          value={filters.loadStatus}
          onChange={handleInputChange}
          className="border border-gray-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
        >
          <option value="all">Todos</option>
          <option value="full">Lleno</option>
          <option value="empty">Vacío</option>
        </select>
      </div>

      <div className="flex flex-col gap-1 w-32">
        <label className="text-xs font-semibold text-gray-600">Material</label>
        <select
          name="groupSupSup"
          value={filters.groupSupSup || "all"}
          onChange={handleInputChange}
          className="border border-gray-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
        >
          <option value="all">Todos</option>
          <option value="Mineral">Mineral</option>
          <option value="Esteril">Esteril</option>
        </select>
      </div>

      <div className="flex flex-col gap-1 w-[350px]">
        <label className="text-xs font-semibold text-gray-600">Geocerca (Máx 3)</label>
        <Select
          isMulti
          options={geofenceData.map((geo: any) => ({
            value: geo.id,
            label: geo.name
          }))}
          styles={{
            control: (base) => ({
              ...base,
              minHeight: '30px',
              height: '30px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              borderColor: '#e5e7eb',
              boxShadow: 'none',
              '&:hover': {
                borderColor: '#d1d5db'
              }
            }),
            menu: (base) => ({ ...base, zIndex: 9999 }),
            valueContainer: (base) => ({
              ...base,
              flexWrap: 'nowrap',
              overflowX: 'auto',
              overflowY: 'hidden',
              height: '28px',
              maxHeight: '28px',
              padding: '0 4px',
              alignItems: 'center',
              '::-webkit-scrollbar': { height: '0px' },
            }),
            input: (base) => ({
              ...base,
              marginTop: 0,
              marginBottom: 0,
              paddingTop: 0,
              paddingBottom: 0,
            }),
            indicatorsContainer: (base) => ({
              ...base,
              height: '28px',
              padding: 0
            }),
            dropdownIndicator: (base) => ({
              ...base,
              padding: '4px',
            }),
            clearIndicator: (base) => ({
              ...base,
              padding: '4px',
            }),
            multiValue: (base) => ({
              ...base,
              display: 'inline-flex',
              flexShrink: 0,
              margin: '0 2px 0 0',
              fontSize: '0.75rem',
            })
          }}
          className="text-xs"
          classNamePrefix="select"
          placeholder="Seleccionar geocercas..."
          onChange={(selectedOptions: any) => {
            if (selectedOptions && selectedOptions.length > 3) {
              return; // Prevent selecting more than 3
            }
            setFilters(prev => ({
              ...prev,
              geofenceId: selectedOptions ? selectedOptions.map((opt: any) => opt.value) : []
            }));
          }}
          value={geofenceData
            .filter((g: any) => Array.isArray(filters.geofenceId) && filters.geofenceId.includes(g.id))
            .map((g: any) => ({ value: g.id, label: g.name }))
          }
        />
      </div>

      <button
        onClick={fetchPaginatedData}
        disabled={isPaginatedFetching || ((!filters.geofenceId || filters.geofenceId.length === 0))}
        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded text-sm font-medium flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mb-0.5 h-[30px]"
      >
        {isPaginatedFetching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
        Buscar
      </button>

      <div className="flex-1"></div>

      <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200">
        <button
          onClick={() => setViewMode('table')}
          className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${viewMode === 'table' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
        >
          <Table2 size={16} className="mr-1 inline" /> Tabla
        </button>
        <button
          onClick={() => setViewMode('charts')}
          className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${viewMode === 'charts' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
        >
          <LineChart size={16} className="mr-1 inline" /> Gráficos
        </button>
      </div>

    </div>
  );
};

export default GeofenceSpeedFilter;
