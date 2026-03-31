import { useState, useMemo } from "react";
import { useFetchData } from "@/hooks/useGlobalQueryV2";
import { Loader2, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { PageTitle } from "@/components/ZShared/PageTitle";

interface GeofenceItem {
  id: string;
  name: string;
  category: string;
  type: string;
  color: string;
  description?: string;
  createdAt?: string;
}

type SortKey = "name" | "category" | "createdAt" | "type";
type SortDirection = "asc" | "desc" | "none";

interface SortConfig {
  key: SortKey;
  direction: SortDirection;
}

const ListGeofence = () => {
  const {
    data: geofenceData = [],
    isLoading,
    isError,
    refetch: refetchGeofenceData,
  } = useFetchData("geofence", "geofence", "");

  const [sortConfig, setSortConfig] = useState<SortConfig>({
    key: "createdAt",
    direction: "desc",
  });

  const handleSort = (key: SortKey) => {
    setSortConfig((current) => {
      if (current.key !== key) {
        return { key, direction: "asc" };
      }
      if (current.direction === "asc") {
        return { key, direction: "desc" };
      }
      if (current.direction === "desc") {
        return { key, direction: "none" };
      }
      return { key, direction: "asc" };
    });
  };

  const sortedData = useMemo(() => {
    if (!geofenceData) return [];
    if (sortConfig.direction === "none") return geofenceData;

    return [...(geofenceData as GeofenceItem[])].sort((a, b) => {
      const aValue = a[sortConfig.key] || "";
      const bValue = b[sortConfig.key] || "";

      if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [geofenceData, sortConfig]);

  const renderSortIcon = (key: SortKey) => {
    if (sortConfig.key !== key || sortConfig.direction === "none")
      return <ArrowUpDown className="w-3 h-3 opacity-30" />;
    return sortConfig.direction === "asc" ? (
      <ArrowUp className="w-3 h-3" />
    ) : (
      <ArrowDown className="w-3 h-3" />
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full w-full">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center h-full w-full gap-4 text-red-500">
        <p>Error cargando geocercas</p>
        <button
          onClick={() => refetchGeofenceData()}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <>
      <PageTitle
        title="Listado de Geocercas"
        description={`Visualiza todas las geocercas del mapa - Total: ${geofenceData.length}`}
        filename="geofences"
        exporData={geofenceData || []}
      />
      <div className="overflow-x-auto bg-white shadow rounded-lg border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                onClick={() => handleSort("name")}
              >
                <div className="flex items-center gap-1">
                  Nombre {renderSortIcon("name")}
                </div>
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                onClick={() => handleSort("category")}
              >
                <div className="flex items-center gap-1">
                  Categoría {renderSortIcon("category")}
                </div>
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                onClick={() => handleSort("createdAt")}
              >
                <div className="flex items-center gap-1">
                  Creado {renderSortIcon("createdAt")}
                </div>
              </th>
              <th
                className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                onClick={() => handleSort("type")}
              >
                <div className="flex items-center justify-end gap-1">
                  Tipo {renderSortIcon("type")}
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sortedData.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-6 py-12 text-center text-gray-500 border-dashed"
                >
                  No hay geocercas registradas.
                </td>
              </tr>
            ) : (
              (sortedData as GeofenceItem[]).map((geo) => (
                <tr
                  key={geo.id}
                  className="hover:bg-blue-50/50 transition-colors group"
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-1 h-8 rounded-full"
                        style={{ backgroundColor: geo.color || "#3B82F6" }}
                      />
                      <span className="font-medium">{geo.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {geo.category || "Sin categoría"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">
                    {geo.createdAt
                      ? new Date(geo.createdAt).toLocaleDateString()
                      : "-"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        geo.type === "circle"
                          ? "bg-purple-50 text-purple-700 border-purple-200"
                          : geo.type === "polyline"
                            ? "bg-yellow-50 text-yellow-700 border-yellow-200"
                            : "bg-blue-50 text-blue-700 border-blue-200"
                      }`}
                    >
                      {geo.type === "circle"
                        ? "Círculo"
                        : geo.type === "polyline"
                          ? "Ruta"
                          : "Polígono"}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default ListGeofence;
