
import { useState } from "react";
import { NavLink } from "react-router-dom";

import {
    LayoutDashboard,
    Server,
    AlertTriangle,
    Activity,
    Zap,
    Database,
    Settings,
    Bell,
    History,
    Repeat,
    GitBranch,
    ChartLine,
    Menu,
    X
} from "lucide-react";

const navigation = [
    { name: "Overview", path: "/", icon: LayoutDashboard },
    { name: "Services", path: "/services", icon: Server },
    { name: "Errors", path: "/errors", icon: AlertTriangle },
    { name: "Events", path: "/events", icon: Activity },
    { name: "Alerts", path: "/alerts", icon: Bell },
    { name: "Alert History", path: "/alert-history", icon: History },
    { name: "Recurring Incidents", path: "/recurring-incidents", icon: Repeat },
    { name: "Incident Analytics", path: "/recurring-incident-analytics", icon: Activity },
    { name: "Incident Correlations", path: "/incident-correlations", icon: GitBranch },
    { name: "Correlation Analytics", path: "/incident-correlation-analytics", icon: ChartLine }
];

function NavigationLinks({ onNavigate }) {
    return (
        <nav className="space-y-2">
            {navigation.map((item) => {
                const Icon = item.icon;

                return (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === "/"}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-4 py-3
                            rounded-lg transition-all
                            ${
                                isActive
                                    ? "bg-indigo-600 text-white"
                                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                            }`
                        }
                    >
                        <Icon size={19} />

                        <span className="text-sm font-medium">
                            {item.name}
                        </span>
                    </NavLink>
                );
            })}
        </nav>
    );
}

function SidebarContent({ onNavigate }) {
    return (
        <div className="flex flex-col h-full">

            {/* Logo */}
            <div className="flex items-center gap-3 mb-10">
                <div className="bg-indigo-600 p-2 rounded-xl">
                    <Zap size={24} className="text-white" />
                </div>

                <div>
                    <h1 className="text-xl font-bold text-white">
                        Pulse Analytics
                    </h1>

                    <p className="text-xs text-slate-400">
                        Monitoring Platform
                    </p>
                </div>
            </div>

            {/* Navigation */}
            <p className="text-xs uppercase tracking-wider
                          text-slate-500 font-semibold mb-4">
                Workspace
            </p>

            <NavigationLinks onNavigate={onNavigate} />

            {/* Bottom section */}
            <div className="mt-auto pt-8 space-y-4">

                <div className="border border-slate-700 rounded-xl p-4">
                    <div className="flex items-center gap-2">
                        <Database
                            size={17}
                            className="text-indigo-400"
                        />

                        <span className="text-sm text-white">
                            Database
                        </span>
                    </div>

                    <p className="text-xs text-slate-400 mt-2">
                        MongoDB connected
                    </p>
                </div>

                <div className="flex items-center gap-3
                                text-slate-400 px-3">
                    <Settings size={18} />

                    <span className="text-sm">
                        Settings
                    </span>
                </div>

            </div>
        </div>
    );
}

function Sidebar() {
    const [menuOpen, setMenuOpen] = useState(false);

    const closeMenu = () => setMenuOpen(false);

    return (
        <>
            {/* Mobile Header */}
            <div className="md:hidden flex items-center
                            justify-between bg-slate-900
                            border-b border-slate-800
                            px-4 py-3 sticky top-0 z-40">

                <div className="flex items-center gap-3">
                    <div className="bg-indigo-600 p-2 rounded-lg">
                        <Zap size={21} className="text-white" />
                    </div>

                    <div>
                        <h1 className="text-lg font-bold text-white">
                            Pulse Analytics
                        </h1>

                        <p className="text-xs text-slate-400">
                            Monitoring Platform
                        </p>
                    </div>
                </div>

                <button
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="text-white p-2 rounded-lg
                               hover:bg-slate-800"
                    aria-label="Toggle navigation menu"
                >
                    {menuOpen ? <X size={26} /> : <Menu size={26} />}
                </button>
            </div>

            {/* Mobile Sidebar Overlay */}
            {menuOpen && (
                <div
                    className="md:hidden fixed inset-0 z-50
                               flex"
                >
                    {/* Background */}
                    <div
                        className="absolute inset-0 bg-black/60"
                        onClick={closeMenu}
                    />

                    {/* Drawer */}
                    <aside className="relative w-72 max-w-[85vw]
                                      h-full bg-slate-900
                                      border-r border-slate-800
                                      p-5 overflow-y-auto">

                        <div className="flex justify-end mb-4">
                            <button
                                onClick={closeMenu}
                                className="text-slate-400
                                           hover:text-white p-2"
                                aria-label="Close navigation"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <SidebarContent onNavigate={closeMenu} />

                    </aside>
                </div>
            )}

            {/* Desktop Sidebar */}
            <aside className="hidden md:flex flex-col
                              w-64 min-h-screen bg-slate-900
                              border-r border-slate-800 p-5">

                <SidebarContent />

            </aside>
        </>
    );
}

export default Sidebar;
