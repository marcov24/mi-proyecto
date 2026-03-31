import { useContext } from "react";
import { GlobalConfigContext } from "../context/ConfigurationContext";
import type { IGlobalData } from "../context/ConfigurationContext";

// Hook para acceder al contexto global de datos
export const useGlobalData = (): IGlobalData => {
  const context = useContext(GlobalConfigContext);
  if (context === undefined) {
    throw new Error('useGlobalData must be used within a GlobalDataProvider');
  }
  return context;
};
