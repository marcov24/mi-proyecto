import { useState } from "react";
import { NavLink } from "react-router";
import { useGlobalData } from "../../hooks/useGlobalData";
import "./styles.css"
import { menuSections } from "./menu";
import { UserInfoModal } from "../User";
// Icons
import { MdKeyboardArrowDown } from "react-icons/md";

const NavMenu = () => {
  const { userData } = useGlobalData();
  const [openMenu, setOpenMenu] = useState<string | null>('realtime');
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);

  const toggleMenu = (menu: string) => {
    setOpenMenu(openMenu === menu ? null : menu);
  };

  return (
    <div className="sidebar--container">
      <div className="logo--container">
        <img
          src="../../gunjop.svg"
          alt="logo"
          className="logo-collapsed"
        />
        <img
          src="../../logo-white.svg"
          alt="logo"
          className="logo-expanded"
        />
      </div>

      <nav>
        {menuSections.map((section) => {
          // Verify Permissions for the section
          if (section.allowedRoles && !section.allowedRoles.includes(userData.role.slug)) {
            return null;
          }

          // Specific Logic for Planification items
          let items = section.items;
          if (section.id === 'planification' && userData.role.slug !== "ROOT") {
            items = items.filter(item => item.label !== "Roles" && item.label !== "Empresas");
          }

          return (
            <div key={section.id} className="mb-2 pb-2 border-b border-zinc-500">
              <button
                onClick={() => toggleMenu(section.id)}
                className="list-header w-full flex items-center justify-between text-xs font-bold text-white uppercase tracking-wide px-[10px] hover:text-zinc-300 transition-colors duration-200"
              >
                <section.icon
                  size={20}
                  color="#FFFFFF"
                  className="collapsed-icon"
                />
                <span>{section.label}</span>
                <MdKeyboardArrowDown
                  size={16}
                  className={`transition-transform duration-300 expanded-icon ${openMenu === section.id ? "rotate-180" : "rotate-0"
                    }`}
                />
              </button>
              <div className={`overflow-hidden transition-all duration-300 ease-in-out ${openMenu === section.id ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0"
                }`}>
                <ul className="flex flex-col text-left">
                  {items.map((item) => (
                    <li
                      key={item.label}
                      className="Item-menu py-2"
                    >
                      <NavLink
                        to={item.href}
                        className={({ isActive }) =>
                          `text-[14px] font-semibold hover:text-[#ff5556] transition-colors duration-200 flex items-center leading-[.9rem] group ${isActive ? "text-[#ff5556]" : "text-[#d4d4d8]"
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {item.icon && (
                              <item.icon color={isActive ? "#ff5556" : "#d4d4d8"} size={20} />
                            )}
                            <span className="leading-[.9rem] transition-timing-function:cubic-bezier(.165,.84,.44,1) transition-all duration-500 ease-in-out will-change-transform translate-x-[-0.4rem] group-hover:translate-x-[.2rem]">
                              {item.label}
                            </span>
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </nav>

      {/* Modal de información de usuario */}
      <UserInfoModal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
      />
    </div>
  );
}

export default NavMenu;