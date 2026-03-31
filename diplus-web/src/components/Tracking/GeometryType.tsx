import {
  Popup,
  Polyline,
  Circle,
  Polygon,
  Tooltip
} from "react-leaflet";
import type { TruckRoutes } from "../../types/tracking";
// Icons
import { BsFillFuelPumpFill } from "react-icons/bs";
import { LuCircleParking } from "react-icons/lu";
// Utild
import { getLowestPoint } from "../../utils/geometry";

interface GeometryTypeProps {
  centerPoint: [number, number],
  avgRadius?: number,
  routeName: string,
  route: TruckRoutes,
  routeColor?: string,
  routePoints?: [number, number][],
  strokeWidth?: number,
  routeInfo?: string
}

const CircleGeometryType = ({ centerPoint, avgRadius = 10, routeName, route, routeColor }: GeometryTypeProps) => {
  let geofenceColor = routeColor || "#000000";
  const radiusInDegrees = avgRadius * 0.000009;
  const isFuelPump = routeName.includes("Grifo");
  const isParking = routeName.includes("Parqueo");
  const isMantenance = routeName.includes("Truck") || routeName.includes("Unimaq");
  const bottomPoint: [number, number] = [
    centerPoint[0] - radiusInDegrees,
    centerPoint[1]
  ];

  if (!routeColor) {
    if (isFuelPump) {
      geofenceColor = "#ae00ff";
    } else if (isParking) {
      geofenceColor = "#0000FF";
    } else if (isMantenance) {
      geofenceColor = "#f5d313";
    }
  }

  return (
    <Circle
      key={`route-circle-${route.id}`}
      center={centerPoint}
      radius={avgRadius}
      pathOptions={{
        color: geofenceColor,
        fillColor: `${geofenceColor}e2`,
        weight: 3,
        opacity: 0.9,
        fillOpacity: 0.3,
        dashArray: "8, 4",
      }}
    >
      <Tooltip
        permanent direction="center"
        className="route-tooltip"
        position={bottomPoint}
      >
        <div
          className="flex flex-row gap-1 items-center text-base font-extrabold text-white px-2 py-1 rounded shadow-lg"
          style={{
            fontSize: "0.8rem",
            minWidth: 60,
            backgroundColor: geofenceColor
          }}
        >
          {isFuelPump && <BsFillFuelPumpFill size="0.8rem" color="#FFFFFF" />}
          {isParking && <LuCircleParking size="0.8rem" color="#FFFFFF" />}
          {routeName}
        </div>
      </Tooltip>
      <Popup>
        <div className="text-sm max-w-xs">
          <h4 className="font-semibold mb-2 text-lg text-blue-600">
            ⚫ {routeName}
          </h4>
          <div className="space-y-1">
            <p>
              <strong>Tipo:</strong>{" "}
              <span className="text-black font-medium">
                Círculo Negro
              </span>
            </p>
            <p>
              <strong>ID:</strong> {route.id}
            </p>
          </div>
        </div>
      </Popup>
    </Circle>
  )
}

const PolygonGeometryType = ({
  routePoints = [],
  routeName,
  routeColor,
  route
}: GeometryTypeProps) => {
  let geofenceColor = routeColor;
  const routeNameSplit = routeName.replace("_", " ");
  const isFuelPump = routeName.includes("Grifo");
  const isParking = routeName.includes("Parqueo");
  const isMantenance = routeName.includes("Truck") || routeName.includes("Unimaq");
  const bottomPoint = getLowestPoint(routePoints);

  if (isFuelPump) {
    geofenceColor = "#ae00ff";
  } else if (isParking) {
    geofenceColor = "#0000FF";
  } else if (isMantenance) {
    geofenceColor = "#f5d313";
  }

  return (
    <Polygon
      key={`route-polygon-${route.id}`}
      positions={routePoints}
      pathOptions={{
        color: geofenceColor,
        fillColor: `${geofenceColor}e2`,
        weight: 3,
        opacity: 0.9,
        fillOpacity: 0.3,
        lineCap: "round",
        lineJoin: "round",
      }}
    >
      <Tooltip
        permanent
        direction="center"
        className="route-tooltip"
        position={bottomPoint}
      >
        <div
          className="flex flex-row gap-1 items-center text-base font-extrabold text-white px-2 py-1 rounded shadow-lg"
          style={{
            fontSize: "0.8rem",
            minWidth: 60,
            backgroundColor: geofenceColor
          }}
        >
          {isFuelPump && <BsFillFuelPumpFill size="0.8rem" color="#000000" />}
          {isParking && <LuCircleParking size="0.8rem" color="#FFFFFF" />}
          {routeNameSplit}
        </div>
      </Tooltip>
      <Popup>
        <div className="text-sm max-w-xs">
          <h4 className="font-semibold mb-2 text-lg text-blue-600">
            🔷 {routeNameSplit}
          </h4>
          <div className="space-y-1">
            <p>
              <strong>Tipo:</strong>{" "}
              <span className="text-blue-600 font-medium">
                Polígono
              </span>
            </p>
            <p>
              <strong>ID:</strong> {route.id}
            </p>
          </div>
        </div>
      </Popup>
    </Polygon>
  );
}

const PolylineGeometryType = ({
  routePoints = [],
  routeName,
  routeColor,
  strokeWidth = 80,
  route,
  routeInfo = ""
}: GeometryTypeProps) => {
  return (
    <Polyline
      key={`route-polyline-${route.id}`}
      positions={routePoints}
      pathOptions={{
        color: routeColor,
        weight: strokeWidth,
        opacity: 0.9,
        dashArray: "12, 6",
        lineCap: "round",
        lineJoin: "round",
      }}
    >
      {routeName && (
        <Tooltip
          permanent
          direction="center"
          className="route-tooltip"
        >
          <div
            className="text-base font-extrabold bg-purple-600 text-white px-3 py-1 rounded-lg shadow-lg"
            style={{ fontSize: "1.1rem" }}
          >
            {routeName}
          </div>
        </Tooltip>
      )}
      <Popup>
        <div className="text-sm max-w-xs">
          <h4 className="font-semibold mb-2 text-lg text-blue-600">
            📏 {routeInfo}
          </h4>
          <div className="space-y-0.5 flex flex-col">
            <span className="flex items-center justify-between">
              <strong>Tipo:</strong>
              <span className="font-medium ml-1 text-purple-600">
                Línea
              </span>
            </span>
            <span className="flex items-center justify-between">
              <strong>ID:</strong> {route.id}
            </span>
            <span className="flex items-center justify-between">
              <strong>Ruta:</strong>{" "}
              <span className="text-purple-600 font-medium">
                {routeInfo}
              </span>
            </span>
          </div>
        </div>
      </Popup>
    </Polyline>
  )
}

export {
  CircleGeometryType,
  PolygonGeometryType,
  PolylineGeometryType
}