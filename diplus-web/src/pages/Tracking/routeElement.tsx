import {
  validRoutes as permittedRoutes,
  validRoutes,
} from "../../store/DefaultRoutes";
import {
  CircleGeometryType,
  PolygonGeometryType,
  PolylineGeometryType
} from "../../components/Tracking/GeometryType";

type RouteElementProps = {
  allRoutes: {
    id: number;
    n: string;
    b: {
      min_x: number;
      min_y: number;
      max_x: number;
      max_y: number;
      cen_x: number;
      cen_y: number;
    };
    p: {
      x: number;
      y: number;
      r: number;
    }[];
  }[];
};
type GeometryType = "circle" | "polyline" | "polygon" | "unknown";



const RouteElements = ({ allRoutes }: RouteElementProps) => {
  const components: React.JSX.Element[] = [];
  const routeStats = { circles: 0, polylines: 0, polygons: 0, unknown: 0 };
  const geocercasPermitidas: string[] = [
    "Route_PB1_PC1//polyline",
    "PC2//polyline",
    "PC3//polyline",
    "PB5//polyline",
    "PB7//polyline",
    "PB4//polyline",
    "PB2//polyline",
    "Route_PB6_PB7//polyline",
    "Route_PB3_PC3//polyline",
    "Route_PB2_PB4//polyline",
    "Route_PB4_PB7//polyline",
    "PD2//polyline",
    "PD1//polyline",
    "PB1//polyline",
    "Route_PD1_PD2//polyline",
    "Route_PB5_PD1//polyline",
    "Route_PB1_PB2//polyline",
    "PC1//polyline",
    "PB6//polyline",
    "Route_PB5_PB6//polyline",
    "Route_PB4_PB5//polyline",
    "PB3//polyline",
    "Parqueo_movil//polygon",
    "Unimaq//polygon",
    "Truck_Shop//polygon",
    "Grifo Principal",
    "Grifo Santos"
  ]

  const filteredRoutes = allRoutes.filter((rt) => geocercasPermitidas.some(gr => rt.n.toLowerCase() === gr.toLowerCase()));

  const getGeometryType = (routeName: string): GeometryType => {
    const lowerName = routeName.toLowerCase();

    if (lowerName.endsWith("//circle")) {
      return "circle";
    } else if (lowerName.endsWith("//polyline")) {
      return "polyline";
    } else if (lowerName.endsWith("//polygon")) {
      return "polygon";
    } else {
      return "unknown"; // Por defecto, o si no tiene sufijo específico
    }
  }

  const tramoColorMap: Record<string, string> = {
    "PC1//polyline": "#8B5CF6",
    "PC2//polyline": "#8B5CF6",
    "PC3//polyline": "#8B5CF6",
    "PB1//polyline": "#8B5CF6",
    "PB2//polyline": "#8B5CF6",
    "PB3//polyline": "#8B5CF6",
    "PB4//polyline": "#8B5CF6",
    "PB5//polyline": "#8B5CF6",
    "PB6//polyline": "#8B5CF6",
    "PB7//polyline": "#8B5CF6",
    "PD1//polyline": "#8B5CF6",
    "PD2//polyline": "#8B5CF6",
  };

  const getCleanRouteName = (routeName: string): string => {
    return routeName
      .replace(/\/\/circle$/i, "")
      .replace(/\/\/polyline$/i, "")
      .replace(/\/\/polygon$/i, "");
  }

  const getRouteColor = (routeId: number, routeName: string) => {
    if (tramoColorMap[routeName]) {
      return tramoColorMap[routeName];
    }
    const colors = ["#F59E0B"];
    return colors[routeId % colors.length];
  }

  const getRouteName = (routeName: string): string | null => {
    const validRouteName = validRoutes.find(
      (route) =>
        route.name.toLocaleLowerCase() === routeName.toLocaleLowerCase()
    );
    if (validRouteName) {
      return validRouteName.name.split("//polyline")[0];
    } else {
      return "";
    }
  }

  const extractTramaFromRouteName = (routeName: string): string | null => {
    const match = routeName.match(/^Route_([^/]+)/i);
    const trama = match ? match[1] : null;
    return trama;
  }

  const getPermittedRouteInfo = (routeName: string) => {
    const trama = extractTramaFromRouteName(routeName);
    if (!trama) return null;

    return permittedRoutes.find((route) =>
      route.tramas.some(
        (tramaPermitida) =>
          tramaPermitida.toLowerCase() === trama.toLowerCase()
      )
    );
  }

  filteredRoutes.forEach((route) => {
    const geometryType = getGeometryType(route.n);
    const cleanName = getCleanRouteName(route.n);
    const routeColor = getRouteColor(route.id, route.n);
    const trama = getRouteName(route.n);
    const routeInfo = getPermittedRouteInfo(route.n);

    const routePoints: [number, number][] = route.p.map((point) => [
      point.y,
      point.x,
    ]);

    // Estadísticas
    if (geometryType === "circle") {
      routeStats.circles++;
    } else if (geometryType === "polyline") {
      routeStats.polylines++;
    } else if (geometryType === "polygon") {
      routeStats.polygons++;
    } else {
      routeStats.unknown++;
    }

    switch (geometryType) {
      case "circle":
        if (routePoints.length > 0) {
          const centerPoint = routePoints[0];
          const avgRadius =
            route.p.reduce((sum, point) => sum + (point.r || 50), 0) /
            route.p.length;

          components.push(
            <CircleGeometryType
              key={`route-circle-${route.id}`}
              centerPoint={centerPoint}
              avgRadius={avgRadius}
              routeName={trama || cleanName}
              route={route}
            />
          )
        }
        break;

      case "polygon":
        if (routePoints.length >= 3) {
          components.push(
            <PolygonGeometryType
              key={`route-polygon-geomtype-${route.id}`}
              routePoints={routePoints}
              routeColor={routeColor}
              routeName={trama || cleanName}
              route={route}
              centerPoint={[0, 0]}
            />
          )
        }
        break;

      case "polyline":
        if (routePoints.length >= 2) {
          const avgRadius =
            route.p.reduce((sum, point) => sum + (point.r || 1), 0) /
            route.p.length;
          const strokeWidth = Math.max(3, Math.min(10, avgRadius / 8));

          components.push(
            <PolylineGeometryType
              key={`route-polyline-geomtype-${route.id}`}
              routePoints={routePoints}
              routeName={trama || ""}
              routeInfo={routeInfo?.name || cleanName}
              routeColor={routeColor}
              strokeWidth={strokeWidth}
              centerPoint={[0, 0]}
              route={route}
            />
          )
        }
        break;
      default:
        if (routePoints.length > 0) {
          const centerPoint = routePoints[0];
          const avgRadius =
            route.p.reduce((sum, point) => sum + (point.r || 50), 0) /
            route.p.length;

          components.push(
            <CircleGeometryType
              key={`route-circle-${route.id}`}
              centerPoint={centerPoint}
              avgRadius={avgRadius}
              routeName={trama || cleanName}
              route={route}
            />
          )
        } else {
          <></>
        }
        break;
    }
  });

  return <>{components}</>;
};

export default RouteElements;