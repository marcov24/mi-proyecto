// ruta: src/pages/Configuration/Configuration.tsx
import { ImageUploader } from "@/components/Configuration/UploaderImage/ImageUploader";
import { InfoImage } from "@/components/Configuration/InfoImage/InfoImage";
import MineralConfiguration from "@/components/Configuration/MineralCard";
import TurnConfiguration from "@/components/Configuration/TurnCard";
import ActivityAverageTimeConfiguration from "@/components/Configuration/ActivityAverageTime";
import { useFetchData } from "../../hooks/useGlobalQueryV2";
import type { IGlobalConfiguration } from "@/types/GlobalConfiguration";


const ConfigurationPage = () => {
  const {
    data = [],
    refetch,
    isFetching,
  } = useFetchData<IGlobalConfiguration[]>(
    "system-config",
    "system-config",
    "isActive=true"
  );
  console.log("Global Configuration Data:", data);

  return (
    <div>
      <div className="grid grid-cols-2 grid-rows-[250px_250px_250px] gap-4">
        <div className="row-span-2 flex flex-col justify-center relative border border-[#ededed] shadow rounded-xl py-2 px-4">
          <MineralConfiguration 
            data={data.filter((item) => item.type === "material")}
            // data={data.filter(item => item.type !== "shift")}
            isLoading={isFetching}
            onRefetch={refetch}
          />
        </div>
        <div className="row-span-2 flex flex-col justify-center relative border border-[#ededed] shadow rounded-xl py-2 px-4">
          <ActivityAverageTimeConfiguration
            data={data.filter((item) => item.type === "trip")}
            isLoading={isFetching}
            onRefetch={refetch}
          />
        </div>
        <div className="flex flex-col justify-center relative border border-[#ededed] shadow  rounded-xl py-2 px-4">
          <TurnConfiguration
            data={data.filter((item) => item.type === "shift")}
            isLoading={isFetching}
            onRefetch={refetch}
          />
        </div>
        <div className="flex flex-col justify-center relative border border-[#ededed] shadow  rounded-xl py-2 px-4">
          <ImageUploader />
        </div>
        <div className="flex flex-col justify-center relative border border-[#ededed] shadow  rounded-xl py-2 px-4">
          <InfoImage
            data={data.filter((item) => item.type === "imagen")}
            isLoading={isFetching}
            onRefetch={refetch}
          />
        </div>
      </div>
    </div>
  );
};

export default ConfigurationPage;
--------------------------------------
import { ImageUploader } from "@/components/Configuration/UploaderImage/ImageUploader";
import { InfoImage } from "@/components/Configuration/InfoImage/InfoImage";
import MineralConfiguration from "@/components/Configuration/MineralCard";
import TurnConfiguration from "@/components/Configuration/TurnCard";
import ActivityAverageTimeConfiguration from "@/components/Configuration/ActivityAverageTime";
import { useFetchData } from "../../hooks/useGlobalQueryV2";
import type { IGlobalConfiguration } from "@/types/GlobalConfiguration";
import { useContext } from "react";
import { GlobalDataContext } from "@/context/GlobalDataContext";


const ConfigurationPage = () => {
  const globalContext = useContext(GlobalDataContext);
  console.log("Global Data Context:", globalContext);
  const {
    data = [],
    refetch,
    isFetching,
  } = useFetchData<IGlobalConfiguration[]>(
    "system-config",
    "system-config",
    "isActive=true"
  );
  console.log("Global Configuration Data:", data);

  return (
    <div>
      <div className="grid grid-cols-2 grid-rows-[250px_250px_250px] gap-4">
        {/* <div className="row-span-2 flex flex-col justify-center relative border border-[#ededed] shadow rounded-xl py-2 px-4">
          <MineralConfiguration 
            data={data.filter((item) => item.type === "material")}
            // data={data.filter(item => item.type !== "shift")}
            isLoading={isFetching}
            onRefetch={refetch}
          />
        </div> */}
        <div className="flex flex-col justify-center relative border border-[#ededed] shadow  rounded-xl py-2 px-4">
          <MineralConfiguration 
            data={data.filter((item) => item.type === "material")}
            // data={data.filter(item => item.type !== "shift")}
            isLoading={isFetching}
            onRefetch={refetch}
          />
        </div>
        <div className="flex flex-col justify-center relative border border-[#ededed] shadow  rounded-xl py-2 px-4">
          <ActivityAverageTimeConfiguration
            data={data.filter((item) => item.type === "trip")}
            isLoading={isFetching}
            onRefetch={refetch}
          />
        </div>
        <div className="flex flex-col justify-center relative border border-[#ededed] shadow  rounded-xl py-2 px-4">
          <TurnConfiguration
            data={data.filter((item) => item.type === "shift")}
            isLoading={isFetching}
            onRefetch={refetch}
          />
        </div>
        <div className="flex flex-col justify-center relative border border-[#ededed] shadow  rounded-xl py-2 px-4">
          <ImageUploader />
        </div>
        <div className="flex flex-col justify-center relative border border-[#ededed] shadow  rounded-xl py-2 px-4">
          <InfoImage
            data={data.filter((item) => item.type === "imagen")}
            isLoading={isFetching}
            onRefetch={refetch}
          />
        </div>
        <div className="flex flex-col justify-center relative border border-[#ededed] shadow  rounded-xl py-2 px-4">
          <button
            className="bg-green-500 text-white py-2 px-4 rounded hover:bg-green-600 transition-colors"
            onClick={() => {
              if (globalContext?.notificationWhastapp) {
                globalContext.notificationWhastapp({
                  title: "Prueba de Notificación",
                  message: "Esta es una notificación de prueba desde la aplicación.",
                  variant: "info",
                  fecha: new Date().toISOString()
                });
              } else {
                console.log("notificationWhastapp function is not available in the context.");
              }
            }}
          >
            Prueba WhatsApp Notification
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfigurationPage;

