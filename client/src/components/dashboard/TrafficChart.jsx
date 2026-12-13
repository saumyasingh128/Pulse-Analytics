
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

import { Activity, RefreshCw, TrendingUp } from "lucide-react";

import api from "../../api/api";
import socket from "../../socket/socket";

function TrafficChart({ range = "24h" }) {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let active = true;

        const to = new Date();
        const from = new Date(to);

        let interval = "hour";

        if (range === "1h") {
            from.setHours(from.getHours() - 1);
            interval = "minute";
        } else if (range === "24h") {
            from.setHours(from.getHours() - 24);
            interval = "hour";
        } else {
            from.setDate(from.getDate() - 7);
            interval = "day";
        }

        const fetchTimeline = async () => {
            try {
                const response = await api.get(
                    "/analytics/timeline",
                    {
                        params: {
                            from: from.toISOString(),
                            to: to.toISOString(),
                            interval
                        }
                    }
                );

                if (!active) return;

                const formattedData = (response.data.data || []).map(item => ({
                    ...item,
                    totalRequests: Number(item.totalRequests) || 0,
                    failedRequests: Number(item.failedRequests) || 0,
                    time: new Date(item.timestamp).toLocaleString(
                        [],
                        range === "7d"
                            ? {
                                month: "short",
                                day: "numeric"
                            }
                            : {
                                hour: "2-digit",
                                minute: "2-digit"
                            }
                    )
                }));

                setData(formattedData);
                setError("");

            } catch (err) {
                console.error("Traffic Chart Error:", err);

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load traffic analytics"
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

        socket.on("new-event", fetchTimeline);
        fetchTimeline();

        return () => {
            active = false;
            socket.off("new-event", fetchTimeline);
        };

    }, [range, retry]);

    return (
        <div className="h-full bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-lg shadow-black/10">

            {/* Chart Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">

                <div className="flex items-start gap-3">

                    <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                        <Activity
                            size={21}
                            className="text-indigo-400"
                        />
                    </div>

                    <div>
                        <h3 className="text-lg font-semibold text-white">
                            Traffic Analytics
                        </h3>

                        <p className="text-sm text-slate-400 mt-1">
                            API request activity over time
                        </p>
                    </div>

                </div>

                <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-800 px-3 py-2 rounded-lg">
                    <TrendingUp size={15} className="text-indigo-400" />
                    {range === "1h"
                        ? "Last Hour"
                        : range === "24h"
                            ? "Last 24 Hours"
                            : "Last 7 Days"}
                </div>

            </div>

            {/* Chart Content */}
            {loading ? (

                <div className="h-[280px] flex flex-col items-center justify-center gap-3">
                    <RefreshCw
                        size={25}
                        className="text-indigo-400 animate-spin"
                    />

                    <p className="text-sm text-slate-400">
                        Loading traffic analytics...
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
                    <div className="p-4 rounded-full bg-slate-800">
                        <Activity
                            size={27}
                            className="text-slate-500"
                        />
                    </div>

                    <p className="text-slate-300 font-medium">
                        No traffic data available
                    </p>

                    <p className="text-slate-500 text-sm text-center">
                        API request activity will appear here when events are received.
                    </p>
                </div>

            ) : (

                <ResponsiveContainer width="100%" height={280}>

                    <LineChart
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
                            dataKey="time"
                            stroke="#94a3b8"
                            tick={{
                                fill: "#94a3b8",
                                fontSize: 11
                            }}
                            axisLine={false}
                            tickLine={false}
                            minTickGap={25}
                            interval="preserveStartEnd"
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
                            itemStyle={{
                                fontSize: "12px",
                                padding: "2px 0"
                            }}
                            cursor={{
                                stroke: "#64748b",
                                strokeDasharray: "4 4"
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
                            dataKey="totalRequests"
                            name="Total Requests"
                            stroke="#818cf8"
                            strokeWidth={3}
                            dot={false}
                            activeDot={{
                                r: 6,
                                fill: "#818cf8",
                                stroke: "#1e1b4b",
                                strokeWidth: 3
                            }}
                        />

                        <Line
                            type="monotone"
                            dataKey="failedRequests"
                            name="Failed Requests"
                            stroke="#f87171"
                            strokeWidth={2.5}
                            dot={false}
                            activeDot={{
                                r: 5,
                                fill: "#f87171",
                                stroke: "#450a0a",
                                strokeWidth: 3
                            }}
                        />

                    </LineChart>

                </ResponsiveContainer>

            )}

        </div>
    );
}

export default TrafficChart;
