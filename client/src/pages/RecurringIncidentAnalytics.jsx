
import { useEffect, useState } from "react";

import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar
} from "recharts";

import {
    Activity,
    AlertTriangle,
    Server,
    TrendingUp,
    RefreshCw
} from "lucide-react";

import api from "../api/api";

const COLORS = ["#22c55e", "#eab308", "#f97316", "#ef4444"];

const RecurringIncidentAnalytics = () => {

    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchAnalytics = async () => {

        try {

            setLoading(true);
            setError("");

            const response = await api.get(
                "/recurring-incidents/analytics"
            );

            setAnalytics(response.data.data);

        } catch (err) {

            console.error("Analytics error:", err);

            setError(
                "Failed to load recurring incident analytics."
            );

        } finally {

            setLoading(false);

        }
    };

    useEffect(() => {

        fetchAnalytics();

    }, []);

    if (loading) {

        return (
            <div className="p-6 text-gray-400">
                Loading analytics...
            </div>
        );

    }

    if (error) {

        return (
            <div className="p-6">

                <p className="text-red-500 mb-4">
                    {error}
                </p>

                <button
                    onClick={fetchAnalytics}
                    className="px-4 py-2 bg-indigo-600 rounded-lg hover:bg-indigo-500"
                >
                    Retry
                </button>

            </div>
        );

    }

    const severityDistribution =
        analytics?.severityDistribution || {};

   const severityData = [
    { name: "Low", value: severityDistribution.low || 0 },
    { name: "Medium", value: severityDistribution.medium || 0 },
    { name: "High", value: severityDistribution.high || 0 },
    { name: "Critical", value: severityDistribution.critical || 0 }
].filter(item => item.value > 0);

    const incidentTrends = analytics?.incidentTrends || [];

    const topAffectedServices =
        analytics?.topAffectedServices || [];

    const totalRecurringIncidents =
        analytics?.totalRecurringIncidents || 0;

    return (

        <div className="min-h-screen bg-slate-950 text-white p-6">

            {/* Header */}

            <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">

                <div>

                    <h1 className="text-3xl font-bold">
                        Recurring Incident Analytics
                    </h1>

                    <p className="text-gray-400 mt-2">
                        Monitor recurring incidents and identify
                        patterns across your services.
                    </p>

                </div>

                <button
                    onClick={fetchAnalytics}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg transition"
                >
                    <RefreshCw size={17} />
                    Refresh Analytics
                </button>

            </div>


            {/* Summary Cards */}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">

                <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">

                    <Activity className="text-indigo-400 mb-3" />

                    <p className="text-gray-400 text-sm">
                        Total Recurring Incidents
                    </p>

                    <h2 className="text-3xl font-bold mt-2">
                        {totalRecurringIncidents}
                    </h2>

                </div>


                <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">

                    <AlertTriangle className="text-red-400 mb-3" />

                    <p className="text-gray-400 text-sm">
                        Critical Patterns
                    </p>

                    <h2 className="text-3xl font-bold mt-2">
                        {severityDistribution.critical || 0}
                    </h2>

                </div>


                <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">

                    <Server className="text-blue-400 mb-3" />

                    <p className="text-gray-400 text-sm">
                        Affected Services
                    </p>

                    <h2 className="text-3xl font-bold mt-2">
                        {topAffectedServices.length}
                    </h2>

                </div>


                <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">

                    <TrendingUp className="text-green-400 mb-3" />

                    <p className="text-gray-400 text-sm">
                        High Severity Patterns
                    </p>

                    <h2 className="text-3xl font-bold mt-2">
                        {severityDistribution.high || 0}
                    </h2>

                </div>

            </div>


            {/* Charts */}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">


                {/* Incident Trends */}

                <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">

                    <h2 className="text-lg font-semibold mb-5">
                        Incident Trends
                    </h2>

                    {incidentTrends.length === 0 ? (

                        <p className="text-gray-500 text-center py-20">
                            No incident trend data available yet.
                        </p>

                    ) : (

                        <ResponsiveContainer width="100%" height={300}>

                            <LineChart data={incidentTrends}>

                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    stroke="#334155"
                                />

                                <XAxis
                                    dataKey="date"
                                    stroke="#94a3b8"
                                />

                                <YAxis stroke="#94a3b8" />

                                <Tooltip />

                                <Line
                                    type="monotone"
                                    dataKey="count"
                                    stroke="#818cf8"
                                    strokeWidth={3}
                                    dot={{ r: 5 }}
                                    activeDot={{ r: 7 }}
                                />

                            </LineChart>

                        </ResponsiveContainer>

                    )}

                </div>


                {/* Severity Distribution */}

                <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">

                    <h2 className="text-lg font-semibold mb-5">
                        Severity Distribution
                    </h2>

                    {totalRecurringIncidents === 0 ? (

                        <p className="text-gray-500 text-center py-20">
                            No severity data available yet.
                        </p>

                    ) : (

                        <ResponsiveContainer width="100%" height={300}>

                            <PieChart>

                                <Pie
                                    data={severityData}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={100}
                                    label
                                >

                                    {severityData.map((entry, index) => (

                                        <Cell
                                            key={entry.name}
                                            fill={COLORS[index]}
                                        />

                                    ))}

                                </Pie>

                                <Tooltip />

                            </PieChart>

                        </ResponsiveContainer>

                    )}

                </div>


                {/* Top Affected Services */}

                <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 xl:col-span-2">

                    <h2 className="text-lg font-semibold mb-5">
                        Top Affected Services
                    </h2>

                    {topAffectedServices.length === 0 ? (

                        <p className="text-gray-500 text-center py-20">
                            No affected service data available yet.
                        </p>

                    ) : (

                        <ResponsiveContainer width="100%" height={300}>

                            <BarChart data={topAffectedServices}>

                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    stroke="#334155"
                                />

                                <XAxis
                                    dataKey="service"
                                    stroke="#94a3b8"
                                />

                                <YAxis stroke="#94a3b8" />

                                <Tooltip />

                                <Bar
                                    dataKey="occurrences"
                                    fill="#818cf8"
                                    radius={[6, 6, 0, 0]}
                                />

                            </BarChart>

                        </ResponsiveContainer>

                    )}

                </div>

            </div>

        </div>

    );

};

export default RecurringIncidentAnalytics;
