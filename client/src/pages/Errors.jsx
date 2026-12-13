
import { useEffect, useState } from "react";

import {
    AlertTriangle,
    ShieldAlert,
    Server,
    Clock,
    RefreshCw,
    Filter,
    Bug
} from "lucide-react";

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Legend
} from "recharts";

import api from "../api/api";
import MetricCard from "../components/dashboard/MetricCard";


const severityColors = {
    info: "#60a5fa",
    warning: "#fbbf24",
    error: "#f87171",
    critical: "#c084fc"
};

const defaultFilters = {
    service: "",
    environment: "",
    severity: "",
    from: "",
    to: ""
};


function Errors() {

    const [data, setData] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [draftFilters, setDraftFilters] =
        useState(defaultFilters);

    const [appliedFilters, setAppliedFilters] =
        useState(defaultFilters);


    // Fetch error analytics
    useEffect(() => {

        let active = true;

        const fetchErrors = async () => {

            try {

                setLoading(true);
                setError("");

                const params = {
                    limit: 10
                };

                if (appliedFilters.service) {
                    params.service = appliedFilters.service;
                }

                if (appliedFilters.environment) {
                    params.environment = appliedFilters.environment;
                }

                if (appliedFilters.severity) {
                    params.severity = appliedFilters.severity;
                }

                if (appliedFilters.from) {
                    params.from = new Date(
                        appliedFilters.from
                    ).toISOString();
                }

                if (appliedFilters.to) {
                    params.to = new Date(
                        appliedFilters.to
                    ).toISOString();
                }

                const response = await api.get(
                    "/analytics/errors",
                    { params }
                );

                if (active) {
                    setData(response.data.data);
                }

            } catch (err) {

                console.error("Error Analytics:", err);

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        "Unable to load error analytics"
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }
        };

        fetchErrors();

        return () => {
            active = false;
        };

    }, [appliedFilters]);


    const updateFilter = (field, value) => {

        setDraftFilters(previous => ({
            ...previous,
            [field]: value
        }));

    };


    const applyFilters = () => {

        setAppliedFilters({ ...draftFilters });

    };


    const resetFilters = () => {

        setDraftFilters(defaultFilters);
        setAppliedFilters({ ...defaultFilters });

    };


    const hasFilters = Object.values(appliedFilters)
        .some(value => value !== "");


    if (loading && !data) {

        return (
            <div className="min-h-[60vh] flex items-center
                            justify-center gap-3">

                <RefreshCw
                    size={25}
                    className="animate-spin text-indigo-400"
                />

                <p className="text-slate-300">
                    Loading error analytics...
                </p>

            </div>
        );

    }


    if (error && !data) {

        return (
            <div className="p-8 flex flex-col items-center gap-4">

                <AlertTriangle
                    size={35}
                    className="text-red-400"
                />

                <p className="text-red-400">{error}</p>

                <button
                    onClick={() =>
                        setAppliedFilters({ ...appliedFilters })
                    }
                    className="bg-indigo-600 px-5 py-2 rounded-lg"
                >
                    Try Again
                </button>

            </div>
        );

    }


    const summary = data?.summary || {};

    const statusData = data?.byStatusCode || [];

    const serviceData = data?.byService || [];

    const severityData = data?.bySeverity || [];

    const endpointData = data?.topEndpoints || [];

    const recentErrors = data?.recentErrors || [];


    return (

        <div className="p-5 md:p-8 space-y-8">

            {/* Page Header */}

            <div className="flex flex-col sm:flex-row
                            sm:items-center justify-between gap-4">

                <div>

                    <div className="flex items-center gap-2 mb-2">

                        <span className="w-2 h-2 rounded-full
                                         bg-red-400"></span>

                        <span className="text-red-400 text-xs
                                         uppercase tracking-wider">
                            Error Monitoring
                        </span>

                    </div>

                    <h2 className="text-2xl md:text-3xl
                                   font-bold text-white">
                        Error Analytics
                    </h2>

                    <p className="text-slate-400 text-sm mt-2">
                        Investigate failures and monitor application health.
                    </p>

                </div>


                <button
                    onClick={() =>
                        setAppliedFilters({ ...appliedFilters })
                    }
                    disabled={loading}
                    className="flex items-center justify-center gap-2
                               bg-indigo-600 hover:bg-indigo-500
                               disabled:opacity-50 px-4 py-2.5
                               rounded-lg text-white"
                >

                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />

                    Refresh

                </button>

            </div>


            {/* API Error Message */}

            {error && (

                <div className="bg-red-500/10 border border-red-500/20
                                rounded-lg p-4 text-red-400 text-sm">
                    {error}
                </div>

            )}


            {/* Overview Cards */}

            <section>

                <h3 className="text-lg font-semibold
                               text-white mb-5">
                    Error Overview
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2
                                xl:grid-cols-4 gap-5">

                    <MetricCard
                        title="Total Errors"
                        value={summary.totalErrors ?? 0}
                        subtitle="Total failed API requests"
                        icon={AlertTriangle}
                    />

                    <MetricCard
                        title="Client Errors"
                        value={summary.clientErrors ?? 0}
                        subtitle="HTTP 4xx responses"
                        icon={ShieldAlert}
                    />

                    <MetricCard
                        title="Server Errors"
                        value={summary.serverErrors ?? 0}
                        subtitle="HTTP 5xx responses"
                        icon={Server}
                    />

                    <MetricCard
                        title="Average Error Latency"
                        value={`${summary.averageResponseTimeMs ?? 0} ms`}
                        subtitle="Average response time of failed requests"
                        icon={Clock}
                    />

                </div>

            </section>


            {/* Filters */}

            <section className="bg-slate-900 border
                                border-slate-800 rounded-xl p-5">

                <div className="flex items-center gap-2 mb-5">

                    <Filter
                        size={19}
                        className="text-indigo-400"
                    />

                    <h3 className="text-white font-semibold">
                        Filter Error Records
                    </h3>

                </div>


                <div className="grid grid-cols-1 sm:grid-cols-2
                                xl:grid-cols-3 gap-4">

                    <div>

                        <label className="block text-sm
                                          text-slate-400 mb-2">
                            Service
                        </label>

                        <select
                            value={draftFilters.service}
                            onChange={e =>
                                updateFilter("service", e.target.value)
                            }
                            className="w-full bg-slate-800 border
                                       border-slate-700 text-white
                                       rounded-lg p-3"
                        >

                            <option value="">All Services</option>

                            <option value="auth-service">
                                auth-service
                            </option>

                            <option value="user-service">
                                user-service
                            </option>

                            <option value="payment-service">
                                payment-service
                            </option>

                            <option value="notification-service">
                                notification-service
                            </option>

                        </select>

                    </div>


                    <div>

                        <label className="block text-sm
                                          text-slate-400 mb-2">
                            Environment
                        </label>

                        <select
                            value={draftFilters.environment}
                            onChange={e =>
                                updateFilter("environment", e.target.value)
                            }
                            className="w-full bg-slate-800 border
                                       border-slate-700 text-white
                                       rounded-lg p-3"
                        >

                            <option value="">All Environments</option>

                            <option value="development">
                                Development
                            </option>

                            <option value="staging">
                                Staging
                            </option>

                            <option value="production">
                                Production
                            </option>

                        </select>

                    </div>


                    <div>

                        <label className="block text-sm
                                          text-slate-400 mb-2">
                            Severity
                        </label>

                        <select
                            value={draftFilters.severity}
                            onChange={e =>
                                updateFilter("severity", e.target.value)
                            }
                            className="w-full bg-slate-800 border
                                       border-slate-700 text-white
                                       rounded-lg p-3"
                        >

                            <option value="">All Severity Levels</option>

                            <option value="warning">Warning</option>

                            <option value="error">Error</option>

                            <option value="critical">Critical</option>

                            <option value="info">Info</option>

                        </select>

                    </div>


                    <div>

                        <label className="block text-sm
                                          text-slate-400 mb-2">
                            From Date
                        </label>

                        <input
                            type="datetime-local"
                            value={draftFilters.from}
                            onChange={e =>
                                updateFilter("from", e.target.value)
                            }
                            className="w-full bg-slate-800 border
                                       border-slate-700 text-white
                                       rounded-lg p-3"
                        />

                    </div>


                    <div>

                        <label className="block text-sm
                                          text-slate-400 mb-2">
                            To Date
                        </label>

                        <input
                            type="datetime-local"
                            value={draftFilters.to}
                            onChange={e =>
                                updateFilter("to", e.target.value)
                            }
                            className="w-full bg-slate-800 border
                                       border-slate-700 text-white
                                       rounded-lg p-3"
                        />

                    </div>

                </div>


                <div className="flex flex-wrap gap-3 mt-5">

                    <button
                        onClick={applyFilters}
                        disabled={loading}
                        className="bg-indigo-600 hover:bg-indigo-500
                                   px-5 py-2.5 rounded-lg text-white
                                   disabled:opacity-50"
                    >
                        Apply Filters
                    </button>

                    <button
                        onClick={resetFilters}
                        disabled={loading}
                        className="bg-slate-800 hover:bg-slate-700
                                   px-5 py-2.5 rounded-lg text-white
                                   disabled:opacity-50"
                    >
                        Reset Filters
                    </button>

                </div>

                {hasFilters && (

                    <p className="text-xs text-indigo-400 mt-4">
                        Custom filters are currently applied.
                    </p>

                )}

            </section>


            {/* Error Charts */}

            <section>

                <h3 className="text-lg font-semibold
                               text-white mb-5">
                    Error Distribution
                </h3>


                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">


                    {/* Status Code Chart */}

                    <div className="bg-slate-900 border
                                    border-slate-800 rounded-xl p-6">

                        <h4 className="font-semibold text-white">
                            Errors by HTTP Status
                        </h4>

                        <p className="text-sm text-slate-400 mt-1 mb-6">
                            Distribution of client and server errors.
                        </p>


                        {statusData.length === 0 ? (

                            <p className="text-slate-400 py-12 text-center">
                                No errors found.
                            </p>

                        ) : (

                            <ResponsiveContainer width="100%" height={280}>

                                <BarChart data={statusData}>

                                    <CartesianGrid
                                        stroke="#334155"
                                        strokeDasharray="3 3"
                                    />

                                    <XAxis
                                        dataKey="statusCode"
                                        stroke="#94a3b8"
                                    />

                                    <YAxis stroke="#94a3b8"/>

                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: "#0f172a",
                                            border: "1px solid #334155",
                                            borderRadius: "10px",
                                            color: "#fff"
                                        }}
                                    />

                                    <Bar
                                        dataKey="count"
                                        name="Errors"
                                        fill="#f87171"
                                        radius={[5, 5, 0, 0]}
                                    />

                                </BarChart>

                            </ResponsiveContainer>

                        )}

                    </div>


                    {/* Severity Chart */}

                    <div className="bg-slate-900 border
                                    border-slate-800 rounded-xl p-6">

                        <h4 className="font-semibold text-white">
                            Errors by Severity
                        </h4>

                        <p className="text-sm text-slate-400 mt-1 mb-6">
                            Breakdown according to event severity.
                        </p>


                        {severityData.length === 0 ? (

                            <p className="text-slate-400 py-12 text-center">
                                No severity data found.
                            </p>

                        ) : (

                            <ResponsiveContainer width="100%" height={280}>

                                <PieChart>

                                    <Pie
                                        data={severityData}
                                        dataKey="count"
                                        nameKey="severity"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={95}
                                        label={({ name, percent }) =>
                                            `${name} ${(percent * 100).toFixed(0)}%`
                                        }
                                    >

                                        {severityData.map((item, index) => (

                                            <Cell
                                                key={item.severity}
                                                fill={
                                                    severityColors[item.severity] ||
                                                    "#818cf8"
                                                }
                                            />

                                        ))}

                                    </Pie>

                                    <Tooltip />

                                    <Legend />

                                </PieChart>

                            </ResponsiveContainer>

                        )}

                    </div>

                </div>

            </section>


            {/* Errors by Service */}

            <section className="bg-slate-900 border
                                border-slate-800 rounded-xl p-6">

                <h3 className="text-lg font-semibold text-white">
                    Errors by Service
                </h3>

                <p className="text-sm text-slate-400 mt-1 mb-5">
                    Services with the highest error counts.
                </p>


                {serviceData.length === 0 ? (

                    <p className="text-slate-400">
                        No service errors recorded.
                    </p>

                ) : (

                    <div className="space-y-5">

                        {serviceData.map(service => {

                            const percentage =
                                summary.totalErrors > 0
                                ? (
                                    service.count /
                                    summary.totalErrors
                                ) * 100
                                : 0;

                            return (

                                <div key={service.service}>

                                    <div className="flex justify-between
                                                    mb-2 text-sm">

                                        <span className="text-slate-300">
                                            {service.service}
                                        </span>

                                        <span className="text-red-400">
                                            {service.count} errors
                                        </span>

                                    </div>

                                    <div className="w-full h-2
                                                    bg-slate-800
                                                    rounded-full overflow-hidden">

                                        <div
                                            className="h-full bg-red-400
                                                       rounded-full"
                                            style={{
                                                width: `${percentage}%`
                                            }}
                                        />

                                    </div>

                                </div>

                            );

                        })}

                    </div>

                )}

            </section>


            {/* Top Failing Endpoints */}

            <section className="bg-slate-900 border
                                border-slate-800 rounded-xl
                                p-6 overflow-x-auto">

                <h3 className="text-lg font-semibold text-white">
                    Most Frequently Failing Endpoints
                </h3>

                <p className="text-sm text-slate-400 mt-1 mb-6">
                    Top five API endpoints ranked by error count.
                </p>


                {endpointData.length === 0 ? (

                    <p className="text-slate-400">
                        No failing endpoints found.
                    </p>

                ) : (

                    <table className="w-full min-w-[550px] text-left">

                        <thead>

                            <tr className="text-xs text-slate-400
                                           uppercase border-b
                                           border-slate-700">

                                <th className="py-4">Service</th>
                                <th>Method</th>
                                <th>Endpoint</th>
                                <th>Error Count</th>

                            </tr>

                        </thead>


                        <tbody>

                            {endpointData.map((endpoint, index) => (

                                <tr
                                    key={`${endpoint.service}-${endpoint.endpoint}-${endpoint.method}`}
                                    className="border-b border-slate-800"
                                >

                                    <td className="py-4 text-white">
                                        {endpoint.service}
                                    </td>

                                    <td>
                                        <span className="bg-slate-800
                                                         text-indigo-300
                                                         px-2 py-1 rounded
                                                         text-xs">
                                            {endpoint.method}
                                        </span>
                                    </td>

                                    <td className="text-slate-300 font-mono text-xs">
                                        {endpoint.endpoint}
                                    </td>

                                    <td className="text-red-400 font-semibold">
                                        {endpoint.errorCount}
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                )}

            </section>


            {/* Recent Error Logs */}

            <section className="bg-slate-900 border
                                border-slate-800 rounded-xl
                                p-6 overflow-x-auto">

                <div className="flex items-center gap-2 mb-5">

                    <Bug size={19} className="text-red-400"/>

                    <h3 className="text-lg font-semibold text-white">
                        Recent Error Logs
                    </h3>

                </div>


                {recentErrors.length === 0 ? (

                    <p className="text-slate-400 py-5">
                        No recent errors found.
                    </p>

                ) : (

                    <table className="w-full min-w-[750px] text-left">

                        <thead>

                            <tr className="text-xs text-slate-400
                                           uppercase border-b
                                           border-slate-700">

                                <th className="py-4">Service</th>
                                <th>Endpoint</th>
                                <th>Status</th>
                                <th>Severity</th>
                                <th>Response Time</th>
                                <th>Timestamp</th>

                            </tr>

                        </thead>


                        <tbody>

                            {recentErrors.map(event => (

                                <tr
                                    key={event._id}
                                    className="border-b border-slate-800
                                               hover:bg-slate-800/40"
                                >

                                    <td className="py-4 text-white">
                                        {event.service}
                                    </td>

                                    <td className="text-slate-300 font-mono text-xs">
                                        {event.endpoint}
                                    </td>

                                    <td className="text-red-400 font-semibold">
                                        {event.statusCode}
                                    </td>

                                    <td>

                                        <span className="text-xs px-2 py-1
                                                         rounded-full"
                                              style={{
                                                  color: severityColors[event.severity] || "#94a3b8",
                                                  backgroundColor: `${severityColors[event.severity] || "#64748b"}20`
                                              }}>
                                            {event.severity}
                                        </span>

                                    </td>

                                    <td className="text-slate-300">
                                        {event.responseTimeMs} ms
                                    </td>

                                    <td className="text-slate-400 text-xs">
                                        {event.timestamp
                                            ? new Date(event.timestamp).toLocaleString()
                                            : "N/A"}
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                )}

            </section>


            {/* Footer */}

            <footer className="border-t border-slate-800 pt-5">

                <p className="text-xs text-slate-500">
                    Pulse Analytics – Error Monitoring System
                </p>

            </footer>

        </div>

    );

}

export default Errors;
