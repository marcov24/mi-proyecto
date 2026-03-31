import { useState, useMemo } from "react";
import { useFetchData } from "@/hooks/useGlobalQueryV2";
import { Loader2, ArrowUpDown, ArrowUp, ArrowDown, Pencil, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import IconClose from "@/icons/IconClose";
import IconToggle from "@/icons/IconToggle";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { patchDataRequest } from "@/api/api";
import { useToast } from "@/hooks/useToaster";
import { ModalDelete } from "@/components/ModalDelete";

interface GeofenceItem {
  id: string;
  name: string;
  category: string;
  type: string;
  color: string;
  description?: string;
  createdAt?: string;
}

type SortKey = 'name' | 'category' | 'createdAt' | 'type' | 'color';
type SortDirection = 'asc' | 'desc' | 'none';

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
  } = useFetchData(
    "geofence",
    "geofence",
  );
  // console.log("geofenceData", geofenceData);

  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingGeofence, setEditingGeofence] = useState<GeofenceItem | null>(null);
  const [formData, setFormData] = useState<Partial<GeofenceItem>>({});

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteUrl, setDeleteUrl] = useState("");

  const updateGeofenceMutation = useMutation({
    mutationFn: async (data: Partial<GeofenceItem> & { id: string }) => {
      const { id, ...rest } = data;
      return await patchDataRequest(`geofence/${id}`, rest);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crud", "geofence"] });
      addToast({
        title: "Geocerca actualizada",
        message: "Los cambios se han guardado correctamente.",
        variant: "success",
      });
      setIsEditModalOpen(false);
    },
    onError: (error) => {
      console.error("Error updating geofence", error);
      addToast({
        title: "Error",
        message: "No se pudo actualizar la geocerca.",
        variant: "destructive",
      });
    }
  });

  const handleEditClick = (geofence: GeofenceItem) => {
    setEditingGeofence(geofence);
    setFormData({
      name: geofence.name,
      category: geofence.category,
      type: geofence.type,
      color: geofence.color
    });
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (id: string) => {
    setDeleteUrl(`geofence/${id}`);
    setIsDeleteModalOpen(true);
  };

  const handleSave = () => {
    if (editingGeofence && formData) {
      updateGeofenceMutation.mutate({
        id: editingGeofence.id,
        ...formData
      });
    }
  };

  const handleInputChange = (field: keyof GeofenceItem, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'createdAt', direction: 'desc' });

  const handleSort = (key: SortKey) => {
    setSortConfig((current) => {
      if (current.key !== key) {
        return { key, direction: 'asc' };
      }
      if (current.direction === 'asc') {
        return { key, direction: 'desc' };
      }
      if (current.direction === 'desc') {
        return { key, direction: 'none' };
      }
      return { key, direction: 'asc' };
    });
  };

  const sortedData = useMemo(() => {
    if (!geofenceData) return [];
    if (sortConfig.direction === 'none') return geofenceData;

    return [...(geofenceData as GeofenceItem[])].sort((a, b) => {
      const aValue = a[sortConfig.key] || '';
      const bValue = b[sortConfig.key] || '';

      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [geofenceData, sortConfig]);

  const renderSortIcon = (key: SortKey) => {
    if (sortConfig.key !== key || sortConfig.direction === 'none') return <ArrowUpDown className="w-3 h-3 opacity-30" />;
    return sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />;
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
    <div className="p-6 bg-gray-50 min-h-screen font-sans text-gray-800">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <span className="bg-blue-600 w-2 h-8 rounded-sm"></span>
            Listado de Geocercas
          </h1>
          <p className="text-gray-500 text-sm mt-1 ml-4">Visualiza todas las geocercas del mapa.</p>
        </div>
        <div className="px-3 py-1 rounded-full text-xs font-mono bg-white border border-gray-300 text-gray-700 shadow-sm">
          Total: {geofenceData.length}
        </div>
      </div>

      <div className="overflow-x-auto bg-white shadow rounded-lg border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center gap-1">
                  Nombre {renderSortIcon('name')}
                </div>
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                onClick={() => handleSort('category')}
              >
                <div className="flex items-center gap-1">
                  Categoría {renderSortIcon('category')}
                </div>
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                onClick={() => handleSort('color')}
              >
                <div className="flex items-center gap-1">
                  Color {renderSortIcon('color')}
                </div>
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                onClick={() => handleSort('createdAt')}
              >
                <div className="flex items-center gap-1">
                  Creado {renderSortIcon('createdAt')}
                </div>
              </th>
              <th
                className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none"
                onClick={() => handleSort('type')}
              >
                <div className="flex items-center justify-end gap-1">
                  Tipo {renderSortIcon('type')}
                </div>
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider select-none">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sortedData.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-500 border-dashed">
                  No hay geocercas registradas.
                </td>
              </tr>
            ) : (
              (sortedData as GeofenceItem[]).map((geo) => (
                <tr key={geo.id} className="hover:bg-blue-50/50 transition-colors group">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-1 h-8 rounded-full"
                        style={{ backgroundColor: geo.color || '#3B82F6' }}
                      />
                      <span className="font-medium">{geo.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {geo.category || 'Sin categoría'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-4 h-4 rounded-full border border-gray-200 shadow-sm"
                        style={{ backgroundColor: geo.color || '#3B82F6' }}
                      />
                      <span className="font-mono text-xs text-gray-400 uppercase">{geo.color || '#3B82F6'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">
                    {geo.createdAt ? new Date(geo.createdAt).toLocaleDateString() : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${geo.type === 'circle' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                      geo.type === 'polyline' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                        'bg-blue-50 text-blue-700 border-blue-200'
                      }`}>
                      {geo.type === 'circle' ? 'Círculo' : geo.type === 'polyline' ? 'Ruta' : 'Polígono'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right">
                    <div className="flex gap-2 justify-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditClick(geo);
                        }}
                        className="text-gray-400 hover:text-blue-600 hover:bg-blue-50"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClick(geo.id);
                        }}
                        className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="sm:max-w-[425px] bg-white">
          <DialogHeader>
            <DialogTitle>Editar Geocerca</DialogTitle>
            <DialogDescription>
              Modifica los detalles de la geocerca aquí. Haz clic en guardar al finalizar.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Nombre
              </Label>
              <Input
                id="name"
                value={formData.name || ''}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="category" className="text-right">
                Categoría
              </Label>
              <Input
                id="category"
                value={formData.category || ''}
                onChange={(e) => handleInputChange('category', e.target.value)}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="type" className="text-right">
                Tipo
              </Label>
              <div className="col-span-3">
                <Select
                  value={formData.type}
                  onValueChange={(value) => handleInputChange('type', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="circle">Círculo</SelectItem>
                    <SelectItem value="polygon">Polígono</SelectItem>
                    <SelectItem value="polyline">Ruta</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="color" className="text-right">
                Color
              </Label>
              <div className="col-span-3 flex items-center gap-2">
                <Input
                  id="color"
                  type="color"
                  value={formData.color || '#000000'}
                  onChange={(e) => handleInputChange('color', e.target.value)}
                  className="w-12 h-10 p-1 cursor-pointer"
                />
                <Input
                  value={formData.color || ''}
                  onChange={(e) => handleInputChange('color', e.target.value)}
                  className="flex-1 uppercase"
                  placeholder="#000000"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsEditModalOpen(false)}
              disabled={updateGeofenceMutation.isPending}
            >
              <IconClose className="fill-zinc-400/50 w-4 h-4" />
              Cancelar
            </Button>
            <Button type="submit" onClick={handleSave} disabled={updateGeofenceMutation.isPending}>
              {updateGeofenceMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <IconToggle className="text-background w-4 h-4" />
              Guardar cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ModalDelete
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        urlDelete={deleteUrl}
        queryKeyToUpdate="geofence"
      />
    </div>
  );
};

export default ListGeofence;