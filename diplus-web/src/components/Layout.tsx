import { Outlet, useLocation } from "react-router";
import NavMenu from "./Sidebar";
import clsx from "clsx";

export default function Layout() {
  const currentYear = new Date().getFullYear();
  const {pathname} = useLocation();

  const routesWithoutLayout = [
    "/",
    "/tracking/historial",
    "/tracking/cycles",
    "/tracking/historial-by-geofence",
    "/tracking/heatmap",
    "/tracking/playback"
  ]

  return (
    <main className="h-screen flex w-full overflow-hidden bg-white dark:bg-black pl-[40px]">
      <NavMenu />
      <div className="flex flex-col flex-1 p-0 bg-white">
        <div className={clsx(`flex flex-col flex-1 overflow-y-auto overflow-x-hidden ${routesWithoutLayout.includes(pathname) ? "":"p-4"}`)}>
          <Outlet />
        </div>
        <div className="text-[12px] py-1 px-2 bg-[#1e1e1e] flex flex-col justify-center md:justify-between text-white h-7">
          <span className="text-center">© {currentYear} Gunjop Terms Privacy Cookies</span>
        </div>
      </div>
    </main>
  );
}
