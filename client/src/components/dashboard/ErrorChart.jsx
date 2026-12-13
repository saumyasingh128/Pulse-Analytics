
import { useEffect, useState } from "react";

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";

import {
    AlertTriangle,
    RefreshCw,
    ShieldAlert
} from "lucide-react";

import api from "../../api/api";
import socket from "../../socket/socket";

function ErrorChart({ range = "24h" }) {
    const [data, setData] = useState([]);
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

        const fetchErrors = async () => {
            try {
                const response = await api.get(
                    "/analytics/errors",
                    {
                        params: {
                            from: from.toISOString(),
                            to: to.toISOString()
                        }
                    }
                );

                if (!active) return;

                const errorData =
                    response.data.data?.byStatusCode || [];

                setData(
                    errorData.map(item => ({
                        ...item,
                        count: Number(item.count) || 0
                    }))
                );

                setError("");

            } catch (err) {
                console.error("Error Chart API Error:", err);

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load error analytics"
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

        socket.on("new-event", fetchErrors);
        fetchErrors();

        return () => {
            active = false;
            socket.off("new-event", fetchErrors);
        };

    }, [range, retry]);

    const totalErrors = data.reduce(
        (total, item) => total + item.count,
        0
    );

    return (
        <div className="h-full bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-lg shadow-black/10">

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">

                <div className="flex items-start gap-3">

                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                        <AlertTriangle
                            size={21}
                            className="text-red-400"
                        />
                    </div>

                    <div>
                        <h3 className="text-lg font-semibold text-white">
                            Error Distribution
                        </h3>

                        <p className="text-sm text-slate-400 mt-1">
                            Failed requests grouped by HTTP status code
                        </p>
                    </div>

                </div>

                <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-800 px-3 py-2 rounded-lg">
                    <ShieldAlert
                        size={15}
                        className="text-red-400"
                    />

                    {range === "1h"
                        ? "Last Hour"
                        : range === "24h"
                            ? "Last 24 Hours"
                            : "Last 7 Days"}
                </div>

            </div>

            {/* Error Summary */}
            {!loading && !error && data.length > 0 && (
                <div className="mb-5 bg-red-500/5 border border-red-500/10 rounded-xl p-4 flex items-center justify-between">

                    <div>
                        <p className="text-xs text-slate-400">
                            Total Failed Requests
                        </p>

                        <p className="text-2xl font-bold text-white mt-1">
                            {totalErrors.toLocaleString()}
                        </p>
                    </div>

                    <div className="p-3 rounded-xl bg-red-500/10">
                        <AlertTriangle
                            size={23}
                            className="text-red-400"
                        />
                    </div>

                </div>
            )}

            {/* Chart */}
            {loading ? (

                <div className="h-[280px] flex flex-col items-center justify-center gap-3">
                    <RefreshCw
                        size={25}
                        className="text-red-400 animate-spin"
                    />

                    <p className="text-sm text-slate-400">
                        Loading error analytics...
                    </p>
                </div>

            ) : error ? (

                <div className="h-[280px] flex flex-col items-center justify-center gap-4">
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

            ) : data.length === 0 ? (

                <div className="h-[280px] flex flex-col items-center justify-center gap-3">
                    <div className="p-4 rounded-full bg-green-500/10">
                        <ShieldAlert
                            size={27}
                            className="text-green-400"
                        />
                    </div>

                    <p className="text-slate-300 font-medium">
                        No errors recorded
                    </p>

                    <p className="text-slate-500 text-sm text-center">
                        No failed requests were found in the selected period.
                    </p>
                </div>

            ) : (

                <ResponsiveContainer width="100%" height={280}>

                    <BarChart
                        data={data}
                        margin={{
                            top: 10,
                            right: 12,
                            left: -15,
                            bottom: 5
                        }}
                    >

                        <CartesianGrid
                            stroke="#334155"
                            strokeDasharray="4 4"
                            vertical={false}
                        />

                        <XAxis
                            dataKey="statusCode"
                            stroke="#94a3b8"
                            tick={{
                                fill: "#94a3b8",
                                fontSize: 11
                            }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(value) => `${value}`}
                        />

                        <YAxis
                            stroke="#94a3b8"
                            tick={{
                                fill: "#94a3b8",
                                fontSize: 11
                            }}
                            axisLine={false}
                            tickLine={false}
                            allowDecimals={false}
                        />

                        <Tooltip
                            cursor={{
                                fill: "rgba(248, 113, 113, 0.08)"
                            }}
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
                            formatter={(value) => [
                                value,
                                "Failed Requests"
                            ]}
                            labelFormatter={(label) =>
                                `HTTP ${label}`
                            }
                        />

                        <Bar
                            dataKey="count"
                            name="Error Count"
                            fill="#f87171"
                            radius={[6, 6, 0, 0]}
                            maxBarSize={55}
                        />

                    </BarChart>

                </ResponsiveContainer>

            )}

        </div>
    );
}

export default ErrorChart;
