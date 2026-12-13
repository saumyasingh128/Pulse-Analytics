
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
    ChartLine
} from "lucide-react";

const navigation = [
    {
        name: "Overview",
        path: "/",
        icon: LayoutDashboard
    },
    {
        name: "Services",
        path: "/services",
        icon: Server
    },
    {
        name: "Errors",
        path: "/errors",
        icon: AlertTriangle
    },
    {
        name: "Events",
        path: "/events",
        icon: Activity
    },
    {
        name: "Alerts",
        path: "/alerts",
        icon: Bell
    },
    {
        name: "Alert History",
        path: "/alert-history",
        icon: History
    },
    {
        name: "Recurring Incidents",
        path: "/recurring-incidents",
        icon: Repeat
    },
    {
        name: "Incident Analytics",
        path: "/recurring-incident-analytics",
        icon: Activity
    },
    {
        name: "Incident Correlations",
        path: "/incident-correlations",
        icon: GitBranch
    },
    {
        name: "Correlation Analytics",
        path: "/incident-correlation-analytics",
        icon: ChartLine
    }
];

function Sidebar() {
    return (
        <aside className="hidden md:flex flex-col w-64
                          min-h-screen bg-slate-900
                          border-r border-slate-800
                          p-5">

            {/* Logo */}
            <div className="flex items-center gap-3 mb-12">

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

            <nav className="space-y-2">

                {navigation.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/"}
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

            {/* Bottom section */}
            <div className="mt-auto space-y-4">

                <div className="border border-slate-700
                                rounded-xl p-4">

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

        </aside>
    );
}

export default Sidebar;
