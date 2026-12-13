
import { useEffect, useState } from "react";

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from "recharts";

import {
    Activity,
    PlusCircle,
    RefreshCw,
    Pencil,
    CheckCircle2,
    TrendingUp
} from "lucide-react";

import api from "../../api/api";


function AlertTrends() {
    const [days, setDays] = useState(7);

    const [trends, setTrends] = useState([]);

    const [totals, setTotals] = useState({
        created: 0,
        updated: 0,
        resolved: 0,
        total: 0
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let active = true;

        const fetchAlertTrends = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get(
                    "/analytics/alert-trends",
                    {
                        params: { days }
                    }
                );

                if (!active) return;

                setTrends(response.data.data || []);

                setTotals(response.data.totals || {
                    created: 0,
                    updated: 0,
                    resolved: 0,
                    total: 0
                });

            } catch (err) {
                console.error("Alert Trends Error:", err);

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load alert trends."
                    );
                }

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchAlertTrends();

        return () => {
            active = false;
        };

    }, [days, retry]);


    const formatDate = (date) => {
        const parsed = new Date(`${date}T00:00:00Z`);

        return parsed.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            timeZone: "UTC"
        });
    };


    const summaryCards = [
        {
            title: "Total Activity",
            value: totals.total,
            icon: Activity,
            color: "text-white",
            background: "bg-indigo-500/10",
            border: "border-indigo-500/20"
        },
        {
            title: "Created",
            value: totals.created,
            icon: PlusCircle,
            color: "text-emerald-400",
            background: "bg-emerald-500/10",
            border: "border-emerald-500/20"
        },
        {
            title: "Updated",
            value: totals.updated,
            icon: Pencil,
            color: "text-blue-400",
            background: "bg-blue-500/10",
            border: "border-blue-500/20"
        },
        {
            title: "Resolved",
            value: totals.resolved,
            icon: CheckCircle2,
            color: "text-purple-400",
            background: "bg-purple-500/10",
            border: "border-purple-500/20"
        }
    ];


    return (
        <div className="space-y-6">

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                <div className="flex items-start gap-3">

                    <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                        <TrendingUp
                            size={21}
                            className="text-indigo-400"
                        />
                    </div>

                    <div>
                        <h2 className="text-lg font-semibold text-white">
                            Alert Trends & History
                        </h2>

                        <p className="text-sm text-slate-400 mt-1">
                            Monitor alert creation, updates, and resolutions over time.
                        </p>
                    </div>

                </div>

                <select
                    value={days}
                    onChange={(e) => setDays(Number(e.target.value))}
                    className="bg-slate-800 border border-slate-700 text-white rounded-lg px-4 py-2.5 text-sm outline-none focus:border-indigo-500"
                >
                    <option value={7}>Last 7 Days</option>
                    <option value={30}>Last 30 Days</option>
                    <option value={90}>Last 90 Days</option>
                </select>

            </div>


            {/* Summary Cards */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">

                {summaryCards.map((card) => {
                    const Icon = card.icon;

                    return (
                        <div
                            key={card.title}
                            className={`rounded-xl border ${card.border} bg-slate-800/50 p-4 transition hover:bg-slate-800`}
                        >

                            <div className="flex items-center justify-between gap-2">

                                <p className="text-xs text-slate-400">
                                    {card.title}
                                </p>

                                <div className={`p-2 rounded-lg ${card.background}`}>
                                    <Icon
                                        size={17}
                                        className={card.color}
                                    />
                                </div>

                            </div>

                            <p className={`text-2xl font-bold mt-3 ${card.color}`}>
                                {Number(card.value || 0).toLocaleString()}
                            </p>

                        </div>
                    );
                })}

            </div>


            {/* Chart Section */}
            <div className="bg-slate-800/30 border border-slate-800 rounded-xl p-4 md:p-5">

                <div className="flex items-center justify-between mb-5">

                    <div>
                        <h3 className="text-white font-semibold">
                            Alert Activity Timeline
                        </h3>

                        <p className="text-xs text-slate-500 mt-1">
                            Daily alert activity for the selected period
                        </p>
                    </div>

                    <span className="text-xs text-slate-400 bg-slate-800 px-3 py-1.5 rounded-lg">
                        {days} Days
                    </span>

                </div>


                {loading ? (

                    <div className="h-80 flex flex-col items-center justify-center gap-3">

                        <RefreshCw
                            size={26}
                            className="text-indigo-400 animate-spin"
                        />

                        <p className="text-sm text-slate-400">
                            Loading alert trends...
                        </p>

                    </div>

                ) : error ? (

                    <div className="h-80 flex flex-col items-center justify-center gap-4">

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

                ) : trends.length === 0 ? (

                    <div className="h-80 flex flex-col items-center justify-center gap-3">

                        <Activity
                            size={30}
                            className="text-slate-500"
                        />

                        <p className="text-slate-300 font-medium">
                            No alert history available
                        </p>

                        <p className="text-slate-500 text-sm text-center">
                            Alert activity will appear here when alerts are recorded.
                        </p>

                    </div>

                ) : (

                    <div className="w-full h-80">

                        <ResponsiveContainer width="100%" height="100%">

                            <LineChart
                                data={trends}
                                margin={{
                                    top: 10,
                                    right: 15,
                                    left: -10,
                                    bottom: 10
                                }}
                            >

                                <CartesianGrid
                                    strokeDasharray="4 4"
                                    stroke="#334155"
                                    vertical={false}
                                />

                                <XAxis
                                    dataKey="date"
                                    tickFormatter={formatDate}
                                    stroke="#94a3b8"
                                    tick={{
                                        fill: "#94a3b8",
                                        fontSize: 11
                                    }}
                                    axisLine={false}
                                    tickLine={false}
                                    minTickGap={20}
                                />

                                <YAxis
                                    allowDecimals={false}
                                    stroke="#94a3b8"
                                    tick={{
                                        fill: "#94a3b8",
                                        fontSize: 11
                                    }}
                                    axisLine={false}
                                    tickLine={false}
                                />

                                <Tooltip
                                    labelFormatter={formatDate}
                                    contentStyle={{
                                        backgroundColor: "#0f172a",
                                        border: "1px solid #334155",
                                        borderRadius: "12px",
                                        padding: "12px",
                                        color: "#fff",
                                        boxShadow: "0 10px 25px rgba(0,0,0,0.3)"
                                    }}
                                    labelStyle={{
                                        color: "#cbd5e1",
                                        fontWeight: 600,
                                        marginBottom: "8px"
                                    }}
                                />

                                <Legend
                                    verticalAlign="bottom"
                                    height={35}
                                    iconType="circle"
                                    wrapperStyle={{
                                        fontSize: "12px",
                                        color: "#cbd5e1",
                                        paddingTop: "15px"
                                    }}
                                />

                                <Line
                                    type="monotone"
                                    dataKey="created"
                                    name="Created"
                                    stroke="#34d399"
                                    strokeWidth={3}
                                    dot={false}
                                    activeDot={{ r: 6 }}
                                />

                                <Line
                                    type="monotone"
                                    dataKey="updated"
                                    name="Updated"
                                    stroke="#60a5fa"
                                    strokeWidth={2.5}
                                    dot={false}
                                    activeDot={{ r: 6 }}
                                />

                                <Line
                                    type="monotone"
                                    dataKey="resolved"
                                    name="Resolved"
                                    stroke="#a78bfa"
                                    strokeWidth={2.5}
                                    dot={false}
                                    activeDot={{ r: 6 }}
                                />

                            </LineChart>

                        </ResponsiveContainer>

                    </div>

                )}

            </div>

        </div>
    );
}

export default AlertTrends;
