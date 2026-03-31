// ruta: src/context/ConfigurationContext.tsx
import { createContext, useState, useEffect } from 'react';
import type { IGlobalConfiguration } from '@/types/GlobalConfiguration';
import { useFetchData } from '@/hooks/useGlobalQueryV2';

export interface IGlobalData {
  mineral: IGlobalConfiguration[];
  shift: IGlobalConfiguration[];
  trip: IGlobalConfiguration[];
  imagen: string;
};

const GlobalConfigContext = createContext<IGlobalData>({
  mineral: [],
  shift: [],
  trip: [],
  imagen: ""
});

export const GlobalConfigProvider = ({ children }: { children: React.ReactNode }) => {
  // Estados
  const [globalData, setGlobalData] = useState<IGlobalData>({
    mineral: [],
    shift: [],
    trip: [],
    imagen: ""
  });

  const {
      data = [],
    } = useFetchData<IGlobalConfiguration[]>(
      "system-config",
      "system-config",
      "isActive=true"
    );

    useEffect(() => {
      if (data.length > 0) {
        setGlobalData({
          mineral: data.filter((item) => (item.type === "mineral") && (item.isActive)),
          shift: data.filter((item) => (item.type === "shift") && (item.isActive)),
          trip: data.filter((item) => (item.type === "trip") && (item.isActive)),
          imagen: data.filter((item) => item.type === "imagen" && item.isActive)[0]?.value || ""
        });
      };
    }, [data]);

    console.log("Global Data in Context:", data);

  return (
    <GlobalConfigContext.Provider value={globalData}>
      {children}
    </GlobalConfigContext.Provider>
  );
};

export { GlobalConfigContext};
