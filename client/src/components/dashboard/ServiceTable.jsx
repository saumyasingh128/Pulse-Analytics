
import { useEffect, useState } from "react";

import {
    Activity,
    AlertTriangle,
    CheckCircle2,
    Server,
    RefreshCw,
    Clock
} from "lucide-react";

import api from "../../api/api";
import socket from "../../socket/socket";


function getHealthStatus(service) {
    const errorRate = Number(service.errorRate || 0);
    const p95 = Number(service.p95ResponseTimeMs || 0);

    if (errorRate >= 10 || p95 >= 2000) {
        return "Critical";
    }

    if (errorRate >= 5 || p95 >= 1000) {
        return "Degraded";
    }

    return "Healthy";
}


function HealthBadge({ status }) {
    const styles = {
        Healthy: "bg-green-500/10 text-green-400 border-green-500/30",
        Degraded: "bg-yellow-500/10 text-yellow-400 border-yellow-500/30",
        Critical: "bg-red-500/10 text-red-400 border-red-500/30"
    };

    const indicators = {
        Healthy: "bg-green-400",
        Degraded: "bg-yellow-400",
        Critical: "bg-red-400"
    };

    return (
        <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${styles[status]}`}>
            <span className={`w-2 h-2 rounded-full ${indicators[status]} ${status === "Critical" ? "animate-pulse" : ""}`} />
            {status}
        </span>
    );
}


function ServiceTable({ range = "24h" }) {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let active = true;

        const to = new Date();
        const from = new Date(to);

        if (range === "1h") {
            from.setHours(from.getHours() - 1);
        } else if (range === "24h") {
            from.setHours(from.getHours() - 24);
        } else {
            from.setDate(from.getDate() - 7);
        }

        const fetchServices = async () => {
            try {
                const response = await api.get(
                    "/analytics/services",
                    {
                        params: {
                            from: from.toISOString(),
                            to: to.toISOString()
                        }
                    }
                );

                if (!active) return;

                setServices(response.data.data.services || []);
                setError("");

            } catch (err) {
                console.error("Service Analytics Error:", err);

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load service analytics"
                    );
                }

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        setLoading(true);
        setError("");

        socket.on("new-event", fetchServices);
        fetchServices();

        return () => {
            active = false;
            socket.off("new-event", fetchServices);
        };

    }, [range, retry]);


    const healthCounts = services.reduce((counts, service) => {
        const status = getHealthStatus(service);
        counts[status]++;
        return counts;
    }, {
        Healthy: 0,
        Degraded: 0,
        Critical: 0
    });


    const totalRequests = services.reduce(
        (total, service) =>
            total + Number(service.totalRequests || 0),
        0
    );


    return (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-lg shadow-black/10">

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">

                <div className="flex items-start gap-3">

                    <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                        <Server
                            size={21}
                            className="text-indigo-400"
                        />
                    </div>

                    <div>
                        <h3 className="text-lg font-semibold text-white">
                            Service Health Monitoring
                        </h3>

                        <p className="text-sm text-slate-400 mt-1">
                            Health and performance across monitored services
                        </p>
                    </div>

                </div>

                <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-800 px-3 py-2 rounded-lg">
                    <Activity size={15} className="text-green-400" />

                    {range === "1h"
                        ? "Last Hour"
                        : range === "24h"
                            ? "Last 24 Hours"
                            : "Last 7 Days"}
                </div>

            </div>


            {/* Loading */}
            {loading ? (

                <div className="h-48 flex flex-col items-center justify-center gap-3">
                    <RefreshCw
                        size={26}
                        className="text-indigo-400 animate-spin"
                    />

                    <p className="text-sm text-slate-400">
                        Loading service analytics...
                    </p>
                </div>

            ) : error ? (

                /* Error */
                <div className="h-48 flex flex-col items-center justify-center gap-4">
                    <AlertTriangle
                        size={28}
                        className="text-red-400"
                    />

                    <p className="text-red-400 text-sm text-center">
                        {error}
                    </p>

                    <button
                        onClick={() => setRetry(prev => prev + 1)}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm transition"
                    >
                        <RefreshCw size={15} />
                        Retry
                    </button>
                </div>

            ) : services.length === 0 ? (

                /* Empty State */
                <div className="h-48 flex flex-col items-center justify-center gap-3">
                    <Server
                        size={30}
                        className="text-slate-500"
                    />

                    <p className="text-slate-300 font-medium">
                        No service data available
                    </p>

                    <p className="text-slate-500 text-sm text-center">
                        Service metrics will appear here when events are received.
                    </p>
                </div>

            ) : (

                <>
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-7">

                        <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4">
                            <div className="flex items-center gap-2 text-slate-400 text-xs">
                                <Server size={15} />
                                Monitored Services
                            </div>

                            <p className="text-2xl font-bold text-white mt-3">
                                {services.length}
                            </p>
                        </div>

                        <div className="bg-green-500/5 border border-green-500/10 rounded-xl p-4">
                            <div className="flex items-center gap-2 text-green-400 text-xs">
                                <CheckCircle2 size={15} />
                                Healthy
                            </div>

                            <p className="text-2xl font-bold text-green-400 mt-3">
                                {healthCounts.Healthy}
                            </p>
                        </div>

                        <div className="bg-yellow-500/5 border border-yellow-500/10 rounded-xl p-4">
                            <div className="flex items-center gap-2 text-yellow-400 text-xs">
                                <Clock size={15} />
                                Degraded
                            </div>

                            <p className="text-2xl font-bold text-yellow-400 mt-3">
                                {healthCounts.Degraded}
                            </p>
                        </div>

                        <div className="bg-red-500/5 border border-red-500/10 rounded-xl p-4">
                            <div className="flex items-center gap-2 text-red-400 text-xs">
                                <AlertTriangle size={15} />
                                Critical
                            </div>

                            <p className="text-2xl font-bold text-red-400 mt-3">
                                {healthCounts.Critical}
                            </p>
                        </div>

                    </div>


                    {/* Total Requests */}
                    <div className="flex items-center justify-between bg-slate-800/50 border border-slate-700/60 rounded-xl p-4 mb-5">

                        <div>
                            <p className="text-xs text-slate-400">
                                Total Requests Across Services
                            </p>

                            <p className="text-xl font-bold text-white mt-1">
                                {totalRequests.toLocaleString()}
                            </p>
                        </div>

                        <Activity
                            size={23}
                            className="text-indigo-400"
                        />

                    </div>


                    {/* Responsive Table */}
                    <div className="overflow-x-auto rounded-xl border border-slate-800">

                        <table className="w-full text-left min-w-[1050px]">

                            <thead className="bg-slate-800/80">

                                <tr className="text-slate-400 text-xs uppercase tracking-wider">

                                    <th className="py-4 px-5">Service</th>
                                    <th className="px-4">Health</th>
                                    <th className="px-4">Requests</th>
                                    <th className="px-4">Errors</th>
                                    <th className="px-4">Error Rate</th>
                                    <th className="px-4">Avg Latency</th>
                                    <th className="px-4">P95 Latency</th>
                                    <th className="px-4">P99 Latency</th>

                                </tr>

                            </thead>


                            <tbody>

                                {services.map((service) => {
                                    const status = getHealthStatus(service);
                                    const errorRate = Number(service.errorRate || 0);

                                    return (
                                        <tr
                                            key={service.service}
                                            className="border-t border-slate-800 text-sm hover:bg-slate-800/40 transition-colors"
                                        >

                                            <td className="py-4 px-5">
                                                <div className="flex items-center gap-3">

                                                    <div className="p-2 rounded-lg bg-indigo-500/10">
                                                        <Server
                                                            size={16}
                                                            className="text-indigo-400"
                                                        />
                                                    </div>

                                                    <span className="text-white font-medium">
                                                        {service.service}
                                                    </span>

                                                </div>
                                            </td>

                                            <td className="px-4">
                                                <HealthBadge status={status} />
                                            </td>

                                            <td className="px-4 text-slate-300 tabular-nums">
                                                {Number(service.totalRequests || 0).toLocaleString()}
                                            </td>

                                            <td className="px-4 text-red-400 tabular-nums">
                                                {Number(service.failedRequests || 0).toLocaleString()}
                                            </td>

                                            <td className={`px-4 font-medium tabular-nums ${
                                                errorRate >= 10
                                                    ? "text-red-400"
                                                    : errorRate >= 5
                                                        ? "text-yellow-400"
                                                        : "text-green-400"
                                            }`}>
                                                {service.errorRate ?? 0}%
                                            </td>

                                            <td className="px-4 text-slate-300 tabular-nums">
                                                {service.averageResponseTimeMs ?? 0} ms
                                            </td>

                                            <td className="px-4 text-yellow-400 tabular-nums">
                                                {service.p95ResponseTimeMs ?? 0} ms
                                            </td>

                                            <td className="px-4 text-orange-400 tabular-nums">
                                                {service.p99ResponseTimeMs ?? 0} ms
                                            </td>

                                        </tr>
                                    );
                                })}

                            </tbody>

                        </table>

                    </div>

                    <p className="text-xs text-slate-500 mt-4">
                        Showing performance metrics for {services.length} monitored service(s).
                    </p>

                </>
            )}

        </div>
    );
}

export default ServiceTable;
