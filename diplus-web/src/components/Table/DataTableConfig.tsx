import {
  // cargo, // Variable no utilizada, comentada
  dataMaterial,
  dataPhase,
  dataTypeVehicle,
  turn,
} from "../../lib/data";

export const tableConfigs = {
  users: {
    searchColumns: ["name"],
    filters: [     
      // { columnId: "cargo", title: "Cargo", options: cargo },
    ],
  },
  enterprises: {
    searchColumns: ["name"],
  },
  vehicles: {
    searchColumns: ["tagName"],
    filters: [{ columnId: "type", title: "Vehiculo", options: dataTypeVehicle },],
  },
  "front-labor": {
    searchColumns: ["name"],
  },
  "plan-day": {
    searchColumns: ["frontLabor"],
    filters: [    
      { columnId: "phase", title: "Fase", options: dataPhase },
    ],
  },
  trips: {
    searchColumns: ["unit"],
    filters: [
        { columnId: "shift", title: "Turno", options: turn },
        { columnId: "tripType", title: "Material", options: dataMaterial },
    ],
  },
};
