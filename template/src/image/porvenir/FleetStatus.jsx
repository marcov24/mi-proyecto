// ruta: src/pages/beaconRT/FleetStatus.jsx

import React, { useState } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { useFetchData } from "@/hooks/useGlobalQuery";
import TimeAgo from "timeago-react";
import { useToast } from "@/hooks/useToaster";
import { ModalComment } from "@/components/Dashboard/FleetStatus/ModalComment";
import IconTruck from "@/icons/IconTruck";
import { useAuthStore } from "@/store/AuthStore";
import clsx from "clsx";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import dayjs from "dayjs";
import { formatFecha } from "@/lib/utilsGeneral";

const extractNumber = (tag) => {
  const match = tag.match(/(\d+)/);
  return match ? parseInt(match[0], 10) : 0;
};

export default function FleetStatus() {
  const { addToast } = useToast();
  const {
    data,
    refetch,
    isFetching,
    isLoading: tripsLoading,
    isError: tripsError,
  } = useFetchData("beacon-truck", "beacon-truck", { refetchInterval: 10000 });
  const [isOpen, setIsOpen] = useState(false);
  const [selectedTruck, setSelectedTruck] = useState(null);
  const userType = useAuthStore((state) => state.type);

  const [columns, setColumns] = useState({
    operativo: {
      name: "Equipos Operativos",
      color: "bg-zinc-50",
      items: [],
    },
    mantenimiento: {
      name: "Mantenimiento Preventivo",
      color: "bg-zinc-50",
      items: [],
    },
    inoperativo: {
      name: "Mantenimiento Correctivo",
      color: "bg-zinc-50",
      items: [],
    },
  });

  React.useEffect(() => {
    if (!data) return;

    const operativoItems = [];
    const mantenimientoItems = [];
    const inoperativoItems = [];

    data.forEach((truck) => {
      const lastComment = truck.comments?.length
        ? truck.comments
            .slice()
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            )[0].comment
        : null;
      const item = {
        id: truck._id,
        content: truck.tag,
        lastUbication: truck.lastUbication,
        updatedAt: truck.updatedAt,
        connectivity: truck.connectivity,
        comment: lastComment,
        changeStatusDate: truck.changeStatusDate,
      };
      if (truck.status === "operativo") operativoItems.push(item);
      else if (truck.status === "mantenimiento") mantenimientoItems.push(item);
      else inoperativoItems.push(item);
    });

    operativoItems.sort(
      (a, b) => extractNumber(a.content) - extractNumber(b.content)
    );
    mantenimientoItems.sort(
      (a, b) => extractNumber(a.content) - extractNumber(b.content)
    );
    inoperativoItems.sort(
      (a, b) => extractNumber(a.content) - extractNumber(b.content)
    );

    setColumns((prev) => ({
      ...prev,
      operativo: { ...prev.operativo, items: operativoItems },
      mantenimiento: { ...prev.mantenimiento, items: mantenimientoItems },
      inoperativo: { ...prev.inoperativo, items: inoperativoItems },
    }));
  }, [data]);

  const onDragEnd = React.useCallback((result) => {
    if (!result.destination) return;
    const { source, destination, draggableId } = result;

    if (source.droppableId !== destination.droppableId) {
      let newStatus;
      if (destination.droppableId === "operativo") {
        newStatus = "operativo";
        addToast({
          title: "Estado actualizado",
          message: `El equipo ${draggableId} ahora está operativo.`,
          variant: "success",
        });
      } else if (destination.droppableId === "mantenimiento") {
        newStatus = "mantenimiento";
        addToast({
          title: "Mantenimiento",
          message: `El equipo ${draggableId} está en mantenimiento.`,
          variant: "warning",
        });
      } else {
        newStatus = "inoperativo";
        addToast({
          title: "Fuera de Servicio",
          message: `El equipo ${draggableId} está fuera de servicio.`,
          variant: "destructive",
        });
      }

      setSelectedTruck({ id: draggableId, status: newStatus });
      setIsOpen(true);
    }
  }, [addToast]);

  const itemColors = {
    operativo: {
      outer: "bg-[#a7c957]",
      inner: "bg-[#86AA31]",
      color: "#D0EE8C",
    },
    mantenimiento: {
      outer: "bg-yellow-400",
      inner: "bg-yellow-500",
      color: "#ffd97d",
    },
    inoperativo: {
      outer: "bg-[#ff9b85]",
      inner: "bg-[#ee6055]",
      color: "#FFAFA9",
    },
  };

  return (
    <>
      <div className="flex-1 w-full bg-cover bg-no-repeat bg-center flex flex-col gap-1">
        <div className="rounded-xl pb-2 px-0">
          <div className="flex items-center gap-2">
            <h1 className="text-black text-md lg:text-xl font-bold leading-none">
              Disponibilidad de la flota
            </h1>
            <span className="text-[10px] text-zinc-400 bg-zinc-100 rounded-[6px] min-w-5 w-fit h-5 flex items-center justify-center px-1 font-bold">
              {data?.length || 0}
            </span>
          </div>
          <p className="text-zinc-400 text-[10.5px] lg:text-xs">
            Resumen de Estatus Operativo (Operativos, Mantenimiento, Fuera de
            Servicio) {new Date().toLocaleDateString()}
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 flex-1 grid-rows-3 xl:grid-rows-1 ">
          <DragDropContext onDragEnd={onDragEnd}>
            {Object.entries(columns).map(([columnId, column]) => (
              <div
                key={columnId}
                className={`w-full flex flex-col items-center select-none p-2 rounded-xl xl:h-[calc(100vh-150px)] h-[calc(28vh)] border border-zinc-200 bg-zinc-100`}
              >
                <div className="w-full pl-1 flex items-center gap-2 h-7">
                  <div
                    className={`text-[10px] font-semibold text-zinc-600 select-none size-[18px] rounded-[5px] flex items-center justify-center bg-zinc-200`}
                  >
                    {column.items.length}
                  </div>
                  <h4 className={`text-zinc-500 text-sm font-bold select-none`}>
                    {column.name}
                  </h4>
                </div>
                <Droppable
                  droppableId={columnId}
                  isDropDisabled={userType !== "admin" && userType !== "edit"}
                >
                  {(provided, snapshot) => (
                    <div
                      {...provided.droppableProps}
                      ref={provided.innerRef}
                      className={`p-1 w-full flex-1 overflow-y-auto custom-scrollbar rounded-xl transition-colors ease-in-out duration-500 grid grid-cols-2 xl:grid-cols-4 items-start auto-rows-min gap-1.5  ${
                        snapshot.isDraggingOver ? "bg-zinc-200" : ""
                      }`}
                    >
                      {column.items.map((item, index) => (
                        <Draggable
                          key={item.id}
                          draggableId={item.id}
                          index={index}
                        >
                          {(provided, snapshot) => (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  {...provided.dragHandleProps}
                                >
                                  <div
                                    className={`p-0.5 rounded-lg shadow ${
                                      itemColors[columnId].outer
                                    } cursor-move select-none outline outline-2 outline-offset-1 outline-transparent hover:outline-black ease-in-out duration-300 flex flex-col gap-1 ${
                                      snapshot.isDragging
                                        ? "rotate-[10deg]"
                                        : ""
                                    }`}
                                  >
                                    <div
                                      className={`${
                                        itemColors[columnId].inner
                                      } rounded-lg py-1 px-1 flex items-center gap-2 ${
                                        item.connectivity === "online"
                                          ? "opacity-100"
                                          : "opacity-35"
                                      }`}
                                    >
                                      <div className="w-8 h-8 overflow-hidden bg-black/20 rounded-lg flex flex-col items-center justify-center font-extrabold text-white leading-none gap-[1px]">
                                        <span className="text-[7px] font-medium text-zinc-50/80">
                                          CAM
                                        </span>
                                        <span className="">
                                          {item.content.split("-").pop()}
                                        </span>
                                      </div>
                                      <div className="flex flex-col gap-0.5 min-w-0">
                                        <IconTruck
                                          className="h-7 w-11"
                                          color={itemColors[columnId].color}
                                        />
                                      </div>
                                    </div>
                                    <div
                                      className={clsx(
                                        "text-[9.5px] select-none leading-[10px] text-left gap-1 line-clamp-2 pl-3 pr-0 py-1 relative before:content-[''] before:w-[4px] before:h-[4px] before:absolute before:top-[7px]  before:left-[6px] before:rounded-full",
                                        item.connectivity === "online"
                                          ? "text-zinc-700 before:bg-zinc-700"
                                          : "text-zinc-700 before:bg-zinc-700"
                                      )}
                                    >
                                      {`Desde: ${formatFecha(
                                        item.changeStatusDate
                                      )} `}{" "}
                                      <br />(
                                      {dayjs(item.changeStatusDate).fromNow()})
                                    </div>
                                  </div>
                                </div>
                              </TooltipTrigger>

                              <TooltipContent
                                side="bottom"
                                className="bg-black text-white text-[11px] px-2.5 py-2.5 rounded-lg max-w-[200px] shadow-none flex flex-col gap-1"
                              >
                                <span
                                  className={clsx(
                                    "relative text-[9.5px] select-none leading-[10px] text-left",
                                    "before:content-[''] before:inline-block before:w-[4px] before:h-[4px] before:rounded-full before:mr-1",
                                    item.connectivity === "online"
                                      ? "text-amber-400 before:bg-amber-400"
                                      : "text-zinc-700 before:bg-zinc-700"
                                  )}
                                >
                                  {item.connectivity === "online"
                                    ? "En línea "
                                    : "Fuera de línea "}{" "}
                                  <TimeAgo
                                    datetime={item.updatedAt}
                                    locale="es"
                                  />
                                </span>
                                {item.comment && (
                                  <div className="flex flex-col gap-0.5 leading-none text-[10px]">
                                    <span className="font-semibold text-zinc-400 text-[10px]">
                                      Comentario:
                                    </span>
                                    <p className="">- {item.comment}</p>
                                  </div>
                                )}
                              </TooltipContent>
                            </Tooltip>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            ))}
          </DragDropContext>
        </div>
      </div>
      <ModalComment
        isOpen={isOpen}
        onClose={(open) => setIsOpen(open)}
        truck={selectedTruck}
        refetch={refetch}
      />
    </>
  );
}
