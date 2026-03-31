import { useState, useCallback, createContext, useEffect } from "react";
// Api
import { useSocketTopicValue } from "../hooks/useSocket";
import { useToast } from "../hooks/useToaster";
import { getDataRequest } from "../api/api";
// Types
import type { ITruckStatusORF } from "../types/truck";
import type { AuthUser } from "../types/users";

interface GlobalDataProviderProps {
  children: React.ReactNode;
}

export interface GlobalData {
  truckStatus: ITruckStatusORF[];
}

export interface GlobalDataContextType {
  data: GlobalData;
  userData: AuthUser;
  setData: React.Dispatch<React.SetStateAction<GlobalData>>;
  clearData: () => void;
  clearUserData: () => void;
  logoutUser: () => void;
  notificationWhastapp?: (params: {
    title: string;
    message: string;
    variant: "info" | "success" | "warning" | "destructive";
    fecha: string;
  }) => void;
}

const GlobalDataContext = createContext<GlobalDataContextType | undefined>(undefined);

export { GlobalDataContext };

const baseUser = {
  id: "",
  firstName: "",
  lastName: "",
  email: "",
  isActive: false,
  companyId: "",
  role: {
    id: "",
    name: "",
    slug: "",
    canRead: false,
    canCreate: false,
    canUpdate: false,
    canDelete: false,
    isActive: false
  },
  company: {
    name: ""
  },
  menus: []
}

export const GlobalDataProvider = ({ children }: GlobalDataProviderProps) => {
  const message = useSocketTopicValue<ITruckStatusORF[]>("miskimayo/tracing/data");
  const { addToast } = useToast();
  const [userData, setUserData] = useState<AuthUser>(baseUser);
  const [data, setData] = useState<GlobalData>({ truckStatus: [] });
  const hasToken = !!(localStorage.getItem('authToken') || sessionStorage.getItem('authToken'));
  const clearData = useCallback(() => setData({ truckStatus: [] }), []);
  const clearUserData = useCallback(() => setUserData(baseUser), []);

  const logoutUser = () => {
    clearData();
    clearUserData();
    localStorage.removeItem('authToken');
    sessionStorage.removeItem('authToken');
    window.location.href = '/';
  }

  const fetchUserInfo = async () => {
    try {
      const response = await getDataRequest("auth/user-info");
      if (response) {
        setUserData(response.data);
      }
    } catch (e) {
      console.error("Error fetching user info:", e);
      if (hasToken) {
        localStorage.removeItem('authToken');
        sessionStorage.removeItem('authToken');
        // window.location.href = '/';
      }
    }
  };

  useEffect(() => {
    if (message) {
      const lastTruckStats = data.truckStatus;
      const lastTruckOperative = lastTruckStats.filter(truck => truck.ubicationType !== "mantenimiento" && truck.lastSeenLocation.ubicationType !== "mantenimiento").length;
      const newTruckStats = message
      const newTruckOperative = message.filter(truck => truck.ubicationType !== "mantenimiento" && truck.lastSeenLocation.ubicationType !== "mantenimiento").length;

      if (lastTruckStats.length > 0) {
        lastTruckStats.forEach((truck) => {
          const currentTruck = message.find((t) => t.unit === truck.unit);

          if (currentTruck && currentTruck.location !== truck.location && truck.location) {
            const truckNumber = truck.unit;
            const isFuelPump = truck.location.includes("Grifo");
            const isParking = truck.location.includes("Parqueo");
            const isMantenance = truck.location.includes("Truck") || truck.location.includes("Unimaq");

            if (isMantenance) {
              addToast({
                title: "Cambio de Estado de Camión",
                message: `El Camion ${truckNumber} entro en mantenimiento`,
                variant: "warning",
              });
            } else if (isFuelPump) {
              addToast({
                title: "Cambio de Estado de Camión",
                message: `El Camion ${truckNumber} entro en ${truck.location}`,
                variant: "warning",
              });
            } else if (isParking) {
              addToast({
                title: "Cambio de Estado de Camión",
                message: `El Camion ${truckNumber} entro en ${truck.location}`,
                variant: "success",
              });
            }
          }
        });
      }

      if (newTruckOperative <= 8 && lastTruckOperative !== newTruckOperative) {
        addToast({
          title: "Alerta de Disponibilidad de Flota",
          message: `La flota de camiones operativos es inferior a 8`,
          variant: "destructive",
        });
      } else if (newTruckOperative < 10 && lastTruckOperative !== newTruckOperative) {
        addToast({
          title: "Alerta de Disponibilidad de Flota",
          message: `La flota de camiones operativos es menor a 9`,
          variant: "warning",
        });
      } else if (newTruckOperative >= 10 && lastTruckOperative !== newTruckOperative) {
        addToast({
          title: "Alerta de Disponibilidad de Flota",
          message: `La flota de camiones operativos es superior a 10`,
          variant: "success",
        });
      }

      setData((values) => ({
        ...values,
        truckStatus: newTruckStats
      }));
    }
  }, [message, data.truckStatus, addToast])

  useEffect(() => {
    const fetchData = async () => {
      await fetchUserInfo();
    };
    fetchData();
  }, []);

  return (
    <GlobalDataContext.Provider value={{ data, setData, userData, logoutUser, clearData, clearUserData }}>
      {children}
    </GlobalDataContext.Provider>
  )
};