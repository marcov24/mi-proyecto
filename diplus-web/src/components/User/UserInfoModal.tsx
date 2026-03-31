import { useGlobalData } from "../../hooks/useGlobalData";
import { RxAvatar } from "react-icons/rx";
import { TbLogout } from "react-icons/tb";
import { MdOutlineEdit } from "react-icons/md";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../ui/dialog";

interface UserInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserInfoModal = ({ isOpen, onClose }: UserInfoModalProps) => {
  const { userData, logoutUser } = useGlobalData();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[400px]">
        <DialogHeader>
          <div className="flex gap-3 items-center">
            <div className="w-12 h-12 bg-gradient-to-br from-[#ff5556] to-[#ee3e2c] rounded-full flex items-center justify-center">
              <RxAvatar color="white" size={24} />
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold">Información de Usuario</DialogTitle>
              <DialogDescription>
                Detalles de la cuenta actual
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        
        <div className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-600">Nombre</label>
              <p className="text-sm text-gray-900 font-semibold">{userData.firstName} {userData.lastName}</p>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-600">Email</label>
              <p className="text-sm text-gray-900">{userData.email}</p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-600">Rol</label>
              <p className="text-sm text-gray-900">{userData.role.name}</p>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-600">Estado</label>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                {userData.isActive ?
                  <p className="text-sm text-green-600 font-medium">Activo</p>:
                  <p className="text-sm text-red-600 font-medium">Inactivo</p>
                }
              </div>
            </div>
          </div>
          
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-600">Última sesión</label>
            <p className="text-sm text-gray-900">
              {new Date().toLocaleString('es-ES', {
                year: 'numeric',
                month: 'long', 
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
          </div>
          
          <div className="pt-4 border-t">
            <div className="flex gap-2 justify-end">
              <button
                onClick={logoutUser}
                className="flex flex-row items-center gap-1 cursor-pointer px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:opacity-80 transition-colors"
              >
                <TbLogout size={16} color="#FFFFFF"/>
                Cerrar sesión
              </button>
              <button
                className="flex flex-row items-center gap-1 cursor-pointer px-4 py-2 text-sm font-medium bg-blue-500 text-white rounded-md hover:opacity-80 transition-colors">
                <MdOutlineEdit size={16} color="#FFFFFF" />
                Editar Perfil
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};