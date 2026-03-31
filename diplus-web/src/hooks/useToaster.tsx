import { useContext } from "react";
import { ToastContext } from "../context/ToastContext";
import type { ToastContextType } from "../context/ToastContext";

// Hook para acceder al contexto global de datos
export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
