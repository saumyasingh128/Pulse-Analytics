
import { useEffect, useMemo, useState } from "react";
import {
    History,
    PlusCircle,
    RefreshCw,
    CheckCircle,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    Filter,
    Clock
} from "lucide-react";

import api from "../api/api";
import socket from "../socket/socket";

const actionStyles = {
    CREATED: {
        color: "text-emerald-400",
        bg: "bg-emerald-500/10",
        icon: PlusCircle
    },
    UPDATED: {
        color: "text-blue-400",
        bg: "bg-blue-500/10",
        icon: RefreshCw
    },
    RESOLVED: {
        color: "text-purple-400",
        bg: "bg-purple-500/10",
        icon: CheckCircle
    }
};

const severityStyles = {
    critical: "bg-red-500/10 text-red-400",
    high: "bg-orange-500/10 text-orange-400",
    medium: "bg-yellow-500/10 text-yellow-400",
    low: "bg-emerald-500/10 text-emerald-400"
};

const formatDate = (date) => {
    if (!date) return "Unknown date";

    return new Date(date).toLocaleString();
};

const AlertHistory = () => {

    const [history, setHistory] = useState([]);

    const [service, setService] = useState("");
    const [action, setAction] = useState("");

    const [page, setPage] = useState(1);
    const limit = 10;

    const [pagination, setPagination] = useState({
        total: 0,
        totalPages: 0
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    // Listen for real-time alert changes
useEffect(() => {

    const handleAlertChange = () => {
        setRefreshKey(prev => prev + 1);
    };

    socket.on("new-alert", handleAlertChange);
    socket.on("alert-updated", handleAlertChange);

    return () => {
        socket.off("new-alert", handleAlertChange);
        socket.off("alert-updated", handleAlertChange);
    };

}, []);

    // Fetch alert history
    useEffect(() => {

        let active = true;

        const fetchHistory = async () => {

            try {

                setLoading(true);
                setError("");

                const response = await api.get("/alert-history", {
                    params: {
                        page,
                        limit,
                        service: service.trim() || undefined,
                        action: action || undefined
                    }
                });

                if (!active) return;

                setHistory(response.data.data || []);
                setPagination(response.data.pagination || {
                    total: 0,
                    totalPages: 0
                });

            } catch (err) {

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Failed to load alert history."
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchHistory();

        return () => {
            active = false;
        };

    }, [page, service, action, refreshKey]);

    // Current page statistics
    const stats = useMemo(() => {

        return {
            created: history.filter(
                item => item.action === "CREATED"
            ).length,

            updated: history.filter(
                item => item.action === "UPDATED"
            ).length,

            resolved: history.filter(
                item => item.action === "RESOLVED"
            ).length
        };

    }, [history]);

    const clearFilters = () => {
        setService("");
        setAction("");
        setPage(1);
    };

    return (

        <div className="p-6 space-y-6 text-white">

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

                <div>
                    <div className="flex items-center gap-3">
                        <History className="text-purple-400" size={28} />

                        <h1 className="text-2xl font-bold">
                            Alert History
                        </h1>
                    </div>

                    <p className="text-gray-400 mt-2">
                        Track alert creation, updates and resolutions.
                    </p>
                </div>

                <div className="bg-gray-800 px-4 py-3 rounded-lg">
                    <p className="text-sm text-gray-400">
                        Total history records
                    </p>

                    <p className="text-2xl font-bold">
                        {pagination.total}
                    </p>
                </div>

            </div>


            {/* Statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                    <div className="flex items-center gap-3">
                        <PlusCircle className="text-emerald-400" />

                        <span className="text-gray-400">
                            Created
                        </span>
                    </div>

                    <p className="text-3xl font-bold mt-3">
                        {stats.created}
                    </p>

                    <p className="text-xs text-gray-500 mt-1">
                        On this page
                    </p>
                </div>


                <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                    <div className="flex items-center gap-3">
                        <RefreshCw className="text-blue-400" />

                        <span className="text-gray-400">
                            Updated
                        </span>
                    </div>

                    <p className="text-3xl font-bold mt-3">
                        {stats.updated}
                    </p>

                    <p className="text-xs text-gray-500 mt-1">
                        On this page
                    </p>
                </div>


                <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                    <div className="flex items-center gap-3">
                        <CheckCircle className="text-purple-400" />

                        <span className="text-gray-400">
                            Resolved
                        </span>
                    </div>

                    <p className="text-3xl font-bold mt-3">
                        {stats.resolved}
                    </p>

                    <p className="text-xs text-gray-500 mt-1">
                        On this page
                    </p>
                </div>

            </div>


            {/* Filters */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">

                <div className="flex items-center gap-2 mb-4">
                    <Filter size={18} className="text-purple-400" />

                    <h2 className="font-semibold">
                        Filter History
                    </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                    <input
                        type="text"
                        placeholder="Search service name..."
                        value={service}
                        onChange={(e) => {
                            setService(e.target.value);
                            setPage(1);
                        }}
                        className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 outline-none focus:border-purple-500"
                    />

                    <select
                        value={action}
                        onChange={(e) => {
                            setAction(e.target.value);
                            setPage(1);
                        }}
                        className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 outline-none focus:border-purple-500"
                    >
                        <option value="">All Actions</option>
                        <option value="CREATED">Created</option>
                        <option value="UPDATED">Updated</option>
                        <option value="RESOLVED">Resolved</option>
                    </select>

                    <button
                        onClick={clearFilters}
                        className="bg-gray-800 hover:bg-gray-700 rounded-lg px-4 py-3 transition"
                    >
                        Clear Filters
                    </button>

                </div>

            </div>


            {/* History Timeline */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">

                <h2 className="font-semibold text-lg mb-6">
                    Activity Timeline
                </h2>

                {loading ? (

                    <div className="text-center py-12 text-gray-400">
                        Loading alert history...
                    </div>

                ) : error ? (

                    <div className="text-center py-12 text-red-400">
                        <AlertCircle className="mx-auto mb-3" size={30} />
                        {error}
                    </div>

                ) : history.length === 0 ? (

                    <div className="text-center py-12 text-gray-400">
                        <History className="mx-auto mb-3" size={35} />

                        <p>No alert history found.</p>

                        <p className="text-sm mt-2">
                            Try changing your filters.
                        </p>
                    </div>

                ) : (

                    <div className="space-y-5">

                        {history.map((item) => {

                            const style =
                                actionStyles[item.action] ||
                                actionStyles.UPDATED;

                            const ActionIcon = style.icon;

                            return (

                                <div
                                    key={item._id}
                                    className="flex gap-4 border-b border-gray-800 pb-5 last:border-0"
                                >

                                    {/* Action icon */}
                                    <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${style.bg}`}>
                                        <ActionIcon
                                            size={20}
                                            className={style.color}
                                        />
                                    </div>


                                    {/* Details */}
                                    <div className="flex-1 min-w-0">

                                        <div className="flex flex-wrap items-center gap-2">

                                            <span className={`font-semibold ${style.color}`}>
                                                {item.action}
                                            </span>

                                            <span className="text-gray-500 text-sm">
                                                {item.type}
                                            </span>

                                            <span className={`text-xs px-2 py-1 rounded-full ${severityStyles[item.severity] || "bg-gray-700 text-gray-300"}`}>
                                                {item.severity}
                                            </span>

                                        </div>


                                        <h3 className="font-medium mt-2 break-words">
                                            {item.service}
                                        </h3>


                                        <p className="text-gray-400 text-sm mt-1 break-words">
                                            {item.message}
                                        </p>


                                        <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-500">

                                            <span className="flex items-center gap-1">
                                                <Clock size={13} />
                                                {formatDate(item.createdAt)}
                                            </span>

                                            <span>
                                                Environment: {item.environment}
                                            </span>

                                            {item.actualValue !== undefined && (
                                                <span>
                                                    Actual value: {item.actualValue}
                                                </span>
                                            )}

                                        </div>

                                    </div>

                                </div>

                            );

                        })}

                    </div>

                )}


                {/* Pagination */}
                {!loading && !error && pagination.totalPages > 1 && (

                    <div className="flex items-center justify-between mt-6 pt-5 border-t border-gray-800">

                        <p className="text-sm text-gray-400">
                            Page {page} of {pagination.totalPages}
                        </p>

                        <div className="flex gap-2">

                            <button
                                disabled={page <= 1}
                                onClick={() => setPage(prev => prev - 1)}
                                className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-40"
                            >
                                <ChevronLeft size={20} />
                            </button>

                            <button
                                disabled={page >= pagination.totalPages}
                                onClick={() => setPage(prev => prev + 1)}
                                className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-40"
                            >
                                <ChevronRight size={20} />
                            </button>

                        </div>

                    </div>

                )}

            </div>

        </div>
    );
};

export default AlertHistory;
