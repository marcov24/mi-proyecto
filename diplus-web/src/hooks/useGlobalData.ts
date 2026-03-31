import { useContext } from "react";
import { GlobalDataContext } from "../context/GlobalDataContext";
import type { GlobalDataContextType } from "../context/GlobalDataContext";

// Hook para acceder al contexto global de datos
export const useGlobalData = (): GlobalDataContextType => {
  const context = useContext(GlobalDataContext);
  if (context === undefined) {
    throw new Error('useGlobalData must be used within a GlobalDataProvider');
  }
  return context;
};
