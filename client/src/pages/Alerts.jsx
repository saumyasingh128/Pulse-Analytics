
import { useEffect, useMemo, useState } from "react";

import {
    AlertTriangle,
    Bell,
    CheckCircle,
    Clock,
    RefreshCw,
    Search,
    ShieldAlert,
    XCircle
} from "lucide-react";

import api from "../api/api";
import socket from "../socket/socket";

function Alerts() {

    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionError, setActionError] = useState("");
    const [search, setSearch] = useState("");
    const [severityFilter, setSeverityFilter] = useState("all");
    const [activeTab, setActiveTab] = useState("active");
    const [resolvingId, setResolvingId] = useState(null);

    // Fetch alerts from backend
    const fetchAlerts = async () => {

        try {

            setLoading(true);
            setError("");

            const response = await api.get("/alerts", {
                params: {
                    limit: 100
                }
            });

            const result = response.data;

            const alertData = Array.isArray(result.data)
                ? result.data
                : Array.isArray(result.data?.alerts)
                    ? result.data.alerts
                    : Array.isArray(result.alerts)
                        ? result.alerts
                        : [];

            setAlerts(alertData);

        } catch (err) {

            console.error("Fetch Alerts Error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load alerts. Please check your backend."
            );

        } finally {

            setLoading(false);

        }

    };

    // Initial fetch
    useEffect(() => {

        fetchAlerts();

    }, []);

    // Real-time Socket.IO listeners
    useEffect(() => {

        const handleNewAlert = (newAlert) => {

            setAlerts((prevAlerts) => {

                const exists = prevAlerts.some(
                    alert => alert._id === newAlert._id
                );

                if (exists) {

                    return prevAlerts.map(alert =>
                        alert._id === newAlert._id
                            ? newAlert
                            : alert
                    );

                }

                return [newAlert, ...prevAlerts];

            });

        };

        const handleAlertUpdate = (updatedAlert) => {

            setAlerts((prevAlerts) => {

                const exists = prevAlerts.some(
                    alert => alert._id === updatedAlert._id
                );

                if (exists) {

                    return prevAlerts.map(alert =>
                        alert._id === updatedAlert._id
                            ? updatedAlert
                            : alert
                    );

                }

                return [updatedAlert, ...prevAlerts];

            });

        };

        socket.on("new-alert", handleNewAlert);
        socket.on("alert-updated", handleAlertUpdate);

        return () => {

            socket.off("new-alert", handleNewAlert);
            socket.off("alert-updated", handleAlertUpdate);

        };

    }, []);

    // Severity helper
    const getSeverity = (alert) => {

        return (
            alert.severity ||
            alert.level ||
            "low"
        ).toLowerCase();

    };

    // Resolve alert
    const handleResolveAlert = async (alertId) => {

        try {

            setResolvingId(alertId);
            setActionError("");

            const response = await api.patch(
                `/alerts/${alertId}/resolve`
            );

            const updatedAlert = response.data.data;

            setAlerts((prevAlerts) =>
                prevAlerts.map(alert =>
                    alert._id === updatedAlert._id
                        ? updatedAlert
                        : alert
                )
            );

        } catch (err) {

            console.error("Resolve Alert Error:", err);

            setActionError(
                err.response?.data?.message ||
                "Unable to resolve alert. Please try again."
            );

        } finally {

            setResolvingId(null);

        }

    };

    // Alert statistics
    const activeCount = alerts.filter(
        alert => !alert.resolved
    ).length;

    const resolvedCount = alerts.filter(
        alert => alert.resolved
    ).length;

    const criticalCount = alerts.filter(
        alert => getSeverity(alert) === "critical"
    ).length;

    const highCount = alerts.filter(
        alert => getSeverity(alert) === "high"
    ).length;

    const mediumCount = alerts.filter(
        alert => getSeverity(alert) === "medium"
    ).length;

    const lowCount = alerts.filter(
        alert => getSeverity(alert) === "low"
    ).length;

    // Filter alerts
    const filteredAlerts = useMemo(() => {

        return alerts.filter((alert) => {

            const severity = getSeverity(alert);

            const matchesTab =
                activeTab === "active"
                    ? !alert.resolved
                    : alert.resolved;

            const matchesSeverity =
                severityFilter === "all" ||
                severity === severityFilter;

            const searchText = search.toLowerCase();

            const matchesSearch = [
                alert.title,
                alert.message,
                alert.service,
                alert.description,
                alert.type,
                alert.alertType,
                alert.environment
            ]
                .filter(Boolean)
                .some(value =>
                    String(value)
                        .toLowerCase()
                        .includes(searchText)
                );

            return (
                matchesTab &&
                matchesSeverity &&
                matchesSearch
            );

        });

    }, [alerts, activeTab, severityFilter, search]);

    // Severity styling
    const getSeverityStyle = (severity) => {

        switch (severity) {

            case "critical":
                return "bg-red-500/10 text-red-400 border-red-500/20";

            case "high":
                return "bg-orange-500/10 text-orange-400 border-orange-500/20";

            case "medium":
                return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";

            case "low":
                return "bg-blue-500/10 text-blue-400 border-blue-500/20";

            default:
                return "bg-slate-500/10 text-slate-400 border-slate-500/20";

        }

    };

    // Format timestamp
    const formatDate = (date) => {

        if (!date) return "Time unavailable";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Time unavailable";
        }

        return parsedDate.toLocaleString();

    };

    return (

        <div className="p-6 md:p-8 space-y-8">

            {/* Header */}

            <div className="flex flex-col md:flex-row
                            md:items-center justify-between gap-4">

                <div>

                    <h1 className="text-3xl font-bold text-white">
                        Alerts Dashboard
                    </h1>

                    <p className="text-slate-400 mt-2">
                        Monitor and investigate application alerts.
                    </p>

                </div>

                <button
                    onClick={fetchAlerts}
                    disabled={loading}
                    className="flex items-center justify-center gap-2
                               bg-indigo-600 hover:bg-indigo-500
                               disabled:opacity-50
                               text-white px-5 py-3 rounded-xl
                               transition"
                >

                    <RefreshCw
                        size={17}
                        className={loading ? "animate-spin" : ""}
                    />

                    Refresh Alerts

                </button>

            </div>


            {/* Statistics */}

            <div className="grid grid-cols-1 sm:grid-cols-2
                            xl:grid-cols-5 gap-5">

                <StatCard
                    title="Total Alerts"
                    value={alerts.length}
                    icon={Bell}
                    color="text-indigo-400"
                />

                <StatCard
                    title="Active Alerts"
                    value={activeCount}
                    icon={AlertTriangle}
                    color="text-orange-400"
                />

                <StatCard
                    title="Resolved"
                    value={resolvedCount}
                    icon={CheckCircle}
                    color="text-emerald-400"
                />

                <StatCard
                    title="Critical"
                    value={criticalCount}
                    icon={ShieldAlert}
                    color="text-red-400"
                />

                <StatCard
                    title="High Severity"
                    value={highCount}
                    icon={Clock}
                    color="text-orange-400"
                />

            </div>


            {/* Additional Severity Summary */}

            <div className="bg-slate-900 border border-slate-800
                            rounded-2xl p-5">

                <h2 className="text-white font-semibold mb-4">
                    Severity Overview
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                    <div className="bg-yellow-500/10 rounded-xl p-4">

                        <p className="text-yellow-400 text-sm">
                            Medium
                        </p>

                        <h3 className="text-white text-2xl font-bold mt-2">
                            {mediumCount}
                        </h3>

                    </div>

                    <div className="bg-blue-500/10 rounded-xl p-4">

                        <p className="text-blue-400 text-sm">
                            Low
                        </p>

                        <h3 className="text-white text-2xl font-bold mt-2">
                            {lowCount}
                        </h3>

                    </div>

                    <div className="bg-slate-800 rounded-xl p-4">

                        <p className="text-slate-400 text-sm">
                            Resolution Rate
                        </p>

                        <h3 className="text-white text-2xl font-bold mt-2">

                            {alerts.length > 0
                                ? `${Math.round(
                                    (resolvedCount / alerts.length) * 100
                                )}%`
                                : "0%"}

                        </h3>

                    </div>

                </div>

            </div>


            {/* Search and Filters */}

            <div className="bg-slate-900 border border-slate-800
                            rounded-2xl p-5">

                <div className="flex flex-col lg:flex-row
                                gap-4 justify-between">

                    {/* Search */}

                    <div className="relative flex-1">

                        <Search
                            size={19}
                            className="absolute left-4 top-1/2
                                       -translate-y-1/2 text-slate-500"
                        />

                        <input
                            type="text"
                            placeholder="Search alerts or services..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full bg-slate-950 border
                                       border-slate-700 rounded-xl
                                       py-3 pl-12 pr-4 text-white
                                       outline-none focus:border-indigo-500"
                        />

                    </div>


                    {/* Severity Filter */}

                    <select
                        value={severityFilter}
                        onChange={(e) =>
                            setSeverityFilter(e.target.value)
                        }
                        className="bg-slate-950 border border-slate-700
                                   rounded-xl px-4 py-3 text-white
                                   outline-none focus:border-indigo-500"
                    >

                        <option value="all">All Severities</option>
                        <option value="critical">Critical</option>
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>

                    </select>

                </div>

            </div>


            {/* Active / Resolved Tabs */}

            <div className="flex flex-wrap gap-3">

                <button
                    onClick={() => setActiveTab("active")}
                    className={`px-5 py-3 rounded-xl font-medium
                        transition ${
                        activeTab === "active"
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                    }`}
                >

                    Active Alerts ({activeCount})

                </button>

                <button
                    onClick={() => setActiveTab("resolved")}
                    className={`px-5 py-3 rounded-xl font-medium
                        transition ${
                        activeTab === "resolved"
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                    }`}
                >

                    Resolved Alerts ({resolvedCount})

                </button>

            </div>


            {/* Alert List */}

            <div className="space-y-4">

                <div className="flex items-center justify-between">

                    <h2 className="text-xl font-semibold text-white">

                        {activeTab === "active"
                            ? "Active Alerts"
                            : "Resolved Alerts"}

                    </h2>

                    <span className="text-sm text-slate-400">
                        {filteredAlerts.length} alerts found
                    </span>

                </div>


                {/* Loading */}

                {loading && (

                    <div className="bg-slate-900 border border-slate-800
                                    rounded-2xl p-12 text-center">

                        <RefreshCw
                            size={30}
                            className="animate-spin text-indigo-400 mx-auto mb-4"
                        />

                        <p className="text-slate-400">
                            Loading alerts...
                        </p>

                    </div>

                )}


                {/* Fetch Error */}

                {!loading && error && (

                    <div className="bg-red-500/10 border
                                    border-red-500/20 rounded-xl p-5">

                        <div className="flex items-center gap-3">

                            <XCircle className="text-red-400" />

                            <p className="text-red-400">
                                {error}
                            </p>

                        </div>

                        <button
                            onClick={fetchAlerts}
                            className="text-sm text-white underline mt-3"
                        >
                            Try again
                        </button>

                    </div>

                )}


                {/* Resolve Error */}

                {actionError && (

                    <div className="bg-red-500/10 border
                                    border-red-500/20 rounded-xl p-4
                                    flex items-center justify-between">

                        <p className="text-red-400 text-sm">
                            {actionError}
                        </p>

                        <button
                            onClick={() => setActionError("")}
                            className="text-red-400 text-sm"
                        >
                            Dismiss
                        </button>

                    </div>

                )}


                {/* Empty State */}

                {!loading && !error && filteredAlerts.length === 0 && (

                    <div className="bg-slate-900 border border-slate-800
                                    rounded-2xl p-12 text-center">

                        <Bell
                            size={40}
                            className="text-slate-600 mx-auto mb-4"
                        />

                        <h3 className="text-white font-semibold text-lg">
                            No alerts found
                        </h3>

                        <p className="text-slate-400 text-sm mt-2">

                            {activeTab === "active"
                                ? "No active alerts. Your system is looking good!"
                                : "No resolved alerts found."}

                        </p>

                    </div>

                )}


                {/* Alert Cards */}

                {!loading && !error && filteredAlerts.map((alert, index) => {

                    const severity = getSeverity(alert);

                    return (

                        <div
                            key={alert._id || alert.id || index}
                            className="bg-slate-900 border border-slate-800
                                       hover:border-slate-700 rounded-2xl
                                       p-5 transition"
                        >

                            <div className="flex flex-col md:flex-row
                                            md:items-center justify-between gap-4">

                                {/* Alert Information */}

                                <div className="flex items-start gap-4">

                                    <div className={`p-3 rounded-xl border
                                        ${getSeverityStyle(severity)}`}>

                                        <AlertTriangle size={21} />

                                    </div>

                                    <div>

                                        <div className="flex flex-wrap
                                                        items-center gap-3">

                                            <h3 className="text-white
                                                           font-semibold">

                                                {alert.title ||
                                                 alert.message ||
                                                 alert.type ||
                                                 "System Alert"}

                                            </h3>

                                            <span className={`text-xs px-3
                                                py-1 rounded-full border
                                                uppercase font-semibold
                                                ${getSeverityStyle(severity)}`}>

                                                {severity}

                                            </span>

                                            <span className={`text-xs px-3
                                                py-1 rounded-full ${
                                                alert.resolved
                                                    ? "bg-emerald-500/10 text-emerald-400"
                                                    : "bg-orange-500/10 text-orange-400"
                                            }`}>

                                                {alert.resolved
                                                    ? "Resolved"
                                                    : "Active"}

                                            </span>

                                        </div>


                                        <p className="text-slate-400 text-sm mt-2">

                                            {alert.description ||
                                             alert.message ||
                                             "No additional description"}

                                        </p>


                                        <div className="flex flex-wrap
                                                        gap-4 mt-3
                                                        text-xs text-slate-500">

                                            <span>
                                                Service: {alert.service || "N/A"}
                                            </span>

                                            <span>
                                                Type: {alert.type || "N/A"}
                                            </span>

                                            <span>
                                                Environment: {alert.environment || "N/A"}
                                            </span>

                                            <span>
                                                Created: {formatDate(alert.createdAt || alert.timestamp)}
                                            </span>

                                            {alert.resolvedAt && (

                                                <span>
                                                    Resolved: {formatDate(alert.resolvedAt)}
                                                </span>

                                            )}

                                        </div>

                                    </div>

                                </div>


                                {/* Resolve Action */}

                                <div className="flex flex-col sm:flex-row
                                                items-start sm:items-center gap-3">

                                    <span className="text-xs text-slate-500">
                                        ID: {alert._id || alert.id || "N/A"}
                                    </span>

                                    {!alert.resolved && (

                                        <button
                                            onClick={() =>
                                                handleResolveAlert(alert._id)
                                            }
                                            disabled={resolvingId === alert._id}
                                            className="flex items-center gap-2
                                                       bg-emerald-600 hover:bg-emerald-700
                                                       disabled:opacity-50
                                                       text-white px-4 py-2
                                                       rounded-lg text-sm transition"
                                        >

                                            {resolvingId === alert._id ? (

                                                <>
                                                    <RefreshCw
                                                        size={15}
                                                        className="animate-spin"
                                                    />
                                                    Resolving...
                                                </>

                                            ) : (

                                                <>
                                                    <CheckCircle size={15} />
                                                    Resolve
                                                </>

                                            )}

                                        </button>

                                    )}

                                </div>

                            </div>

                        </div>

                    );

                })}

            </div>

        </div>

    );

}


// Reusable Statistics Card
function StatCard({ title, value, icon: Icon, color }) {

    return (

        <div className="bg-slate-900 border border-slate-800
                        rounded-2xl p-5">

            <div className="flex items-center justify-between">

                <div>

                    <p className="text-sm text-slate-400">
                        {title}
                    </p>

                    <h2 className="text-3xl font-bold text-white mt-3">
                        {value}
                    </h2>

                </div>

                <div className={`p-3 rounded-xl bg-slate-800 ${color}`}>

                    <Icon size={23} />

                </div>

            </div>

        </div>

    );

}

export default Alerts;
