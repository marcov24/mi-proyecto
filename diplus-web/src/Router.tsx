import { createBrowserRouter, RouterProvider } from "react-router";
import AnalisisRuta from "./pages/Tracking";
import HistoryTabs from "./pages/Tracking/HistoryTabs";
import TruckDashboard from "./pages/Truck";
import OperatorDashboard from "./pages/Operator";
// Tracking
import Playback from "./pages/Tracking/Playback";
import Heatmap from "./pages/Tracking/Heatmap";
import TemporalSummary from "./pages/Tracking/TemporalSummary";

import CyclesDay from "./pages/Cycles/CyclesDay";
import CycleMonthly from "./pages/Cycles/CyclesMonthly";

import Layout from "./components/Layout";



const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { path: "/", element: <AnalisisRuta /> },
      { path: "/truck/dashboard", element: <TruckDashboard /> },
      { path: "/operator/dashboard", element: <OperatorDashboard /> },
      { path: "/cycles-day", element: <CyclesDay /> },
      { path: "/cycles-monthly", element: <CycleMonthly /> },
      // Tracking
      { path: "/tracking", element: <AnalisisRuta /> },
      { path: "/tracking/historial", element: <HistoryTabs /> },
      { path: "/tracking/playback", element: <Playback /> },
      { path: "/tracking/heatmap", element: <Heatmap /> },
      { path: "/tracking/summary", element: <TemporalSummary /> },
    ]
  }
]);

const Router = () => {
  return (
    <RouterProvider router={router} />
  )
}

export default Router;