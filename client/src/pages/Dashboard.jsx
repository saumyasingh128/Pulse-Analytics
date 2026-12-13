
import { useCallback, useEffect, useState } from "react";

import socket from "../socket/socket";
import api from "../api/api";

import {
    Activity,
    CheckCircle2,
    AlertTriangle,
    Clock,
    RefreshCw,
    TrendingUp,
    Gauge,
    History,
    Server,
    ShieldCheck
} from "lucide-react";

import MetricCard from "../components/dashboard/MetricCard";
import TrafficChart from "../components/dashboard/TrafficChart";
import ErrorChart from "../components/dashboard/ErrorChart";
import ServiceTable from "../components/dashboard/ServiceTable";
import AlertTrends from "../components/dashboard/AlertTrends";


function getDateRange(range) {
    const to = new Date();
    const from = new Date(to);

    if (range === "1h") {
        from.setHours(from.getHours() - 1);
    } else if (range === "24h") {
        from.setHours(from.getHours() - 24);
    } else if (range === "7d") {
        from.setDate(from.getDate() - 7);
    }

    return {
        from: from.toISOString(),
        to: to.toISOString()
    };
}


function Dashboard() {
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [timeRange, setTimeRange] = useState("24h");

    const fetchAnalytics = useCallback(async (showLoading = true) => {
        try {
            if (showLoading) {
                setLoading(true);
            }

            setError("");

            const params = getDateRange(timeRange);

            const response = await api.get("/analytics/summary", {
                params
            });

            setSummary(response.data.data);

        } catch (err) {
            console.error("Dashboard API Error:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load analytics."
            );

        } finally {
            if (showLoading) {
                setLoading(false);
            }
        }
    }, [timeRange]);


    useEffect(() => {
        fetchAnalytics(true);

        const handleNewEvent = () => {
            fetchAnalytics(false);
        };

        socket.on("new-event", handleNewEvent);

        return () => {
            socket.off("new-event", handleNewEvent);
        };

    }, [fetchAnalytics]);


    const ranges = [
        { label: "Last Hour", value: "1h" },
        { label: "24 Hours", value: "24h" },
        { label: "7 Days", value: "7d" }
    ];


    if (loading) {
        return (
            <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 p-6">

                <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
                    <RefreshCw
                        size={30}
                        className="text-indigo-400 animate-spin"
                    />
                </div>

                <p className="text-white font-semibold">
                    Loading Pulse Analytics...
                </p>

                <p className="text-slate-500 text-sm text-center">
                    Fetching application performance metrics
                </p>

            </div>
        );
    }


    if (error || !summary) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center p-6">

                <div className="max-w-md w-full bg-slate-900 border border-red-500/20 rounded-2xl p-8 text-center">

                    <div className="mx-auto w-14 h-14 rounded-xl bg-red-500/10 flex items-center justify-center mb-5">
                        <AlertTriangle
                            size={28}
                            className="text-red-400"
                        />
                    </div>

                    <h2 className="text-white text-xl font-semibold mb-2">
                        Analytics unavailable
                    </h2>

                    <p className="text-slate-400 text-sm mb-6">
                        {error || "Analytics data unavailable"}
                    </p>

                    <button
                        onClick={() => fetchAnalytics(true)}
                        className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 rounded-lg text-white text-sm font-medium transition"
                    >
                        <RefreshCw size={16} />
                        Try Again
                    </button>

                </div>

            </div>
        );
    }


    return (
        <div className="w-full min-w-0 p-3 sm:p-5 lg:p-7 space-y-7">

            {/* Dashboard Header */}
            <section className="relative overflow-hidden rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 p-5 sm:p-7 lg:p-8">

                <div className="absolute -top-24 -right-16 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

                <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">

                    <div className="min-w-0">

                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 mb-4">

                            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />

                            <span className="text-green-400 text-xs font-semibold uppercase tracking-wider">
                                System Monitoring Active
                            </span>

                        </div>

                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white">
                            Performance Overview
                        </h1>

                        <p className="text-slate-400 text-sm sm:text-base mt-3 max-w-xl leading-relaxed">
                            Monitor application activity, API performance,
                            service health, and system reliability from one place.
                        </p>

                    </div>

                    <button
                        onClick={() => fetchAnalytics(true)}
                        className="w-full lg:w-auto inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-5 py-3 rounded-xl text-white text-sm font-semibold transition shadow-lg shadow-indigo-950/30"
                    >
                        <RefreshCw size={17} />
                        Refresh Dashboard
                    </button>

                </div>


                {/* Platform Highlights */}
                <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-3 mt-8">

                    <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4">

                        <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
                            <Activity size={15} />
                            Monitoring
                        </div>

                        <p className="text-white font-semibold text-sm">
                            Real-time analytics
                        </p>

                    </div>


                    <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4">

                        <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
                            <Server size={15} />
                            Platform
                        </div>

                        <p className="text-white font-semibold text-sm">
                            Multi-service monitoring
                        </p>

                    </div>


                    <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4">

                        <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
                            <ShieldCheck size={15} />
                            Analytics
                        </div>

                        <p className="text-white font-semibold text-sm">
                            Performance insights
                        </p>

                    </div>

                </div>

            </section>


            {/* Time Range Filter */}
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5">

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">

                    <div>
                        <h2 className="text-white font-semibold">
                            Analytics Time Range
                        </h2>

                        <p className="text-slate-500 text-sm mt-1">
                            Choose the period used for your performance metrics.
                        </p>
                    </div>

                    <div className="grid grid-cols-3 sm:flex gap-2">

                        {ranges.map((range) => (
                            <button
                                key={range.value}
                                onClick={() => setTimeRange(range.value)}
                                className={`px-3 sm:px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                                    timeRange === range.value
                                        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-950/40"
                                        : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                                }`}
                            >
                                {range.label}
                            </button>
                        ))}

                    </div>

                </div>

            </section>


            {/* Performance Metrics */}
            <section className="min-w-0">

                <div className="mb-5">
                    <div className="flex items-center gap-2">

                        <Activity
                            size={19}
                            className="text-indigo-400"
                        />

                        <h2 className="text-lg font-semibold text-white">
                            Key Performance Metrics
                        </h2>

                    </div>

                    <p className="text-slate-500 text-sm mt-1">
                        Overview of application performance and reliability.
                    </p>
                </div>


                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">

                    <MetricCard
                        title="Total Requests"
                        value={(summary.totalRequests || 0).toLocaleString()}
                        subtitle="Total monitored API requests"
                        icon={Activity}
                    />

                    <MetricCard
                        title="Success Rate"
                        value={`${summary.successRate ?? 0}%`}
                        subtitle={`${summary.successfulRequests || 0} successful requests`}
                        icon={CheckCircle2}
                    />

                    <MetricCard
                        title="Error Rate"
                        value={`${summary.errorRate ?? 0}%`}
                        subtitle={`${summary.failedRequests || 0} failed requests`}
                        icon={AlertTriangle}
                    />

                    <MetricCard
                        title="Average Latency"
                        value={`${summary.averageResponseTimeMs ?? 0} ms`}
                        subtitle="Average API response time"
                        icon={Clock}
                    />

                    <MetricCard
                        title="P95 Latency"
                        value={`${summary.p95ResponseTimeMs ?? 0} ms`}
                        subtitle="95% of requests completed within this time"
                        icon={Gauge}
                    />

                    <MetricCard
                        title="P99 Latency"
                        value={`${summary.p99ResponseTimeMs ?? 0} ms`}
                        subtitle="99% of requests completed within this time"
                        icon={TrendingUp}
                    />

                </div>

            </section>


            {/* Traffic and Error Analytics */}
            <section className="min-w-0">

                <div className="mb-5">

                    <div className="flex items-center gap-2">

                        <TrendingUp
                            size={19}
                            className="text-indigo-400"
                        />

                        <h2 className="text-lg font-semibold text-white">
                            Application Analytics
                        </h2>

                    </div>

                    <p className="text-slate-500 text-sm mt-1">
                        Track request traffic and application errors over time.
                    </p>

                </div>


                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5 min-w-0">

                    <div className="min-w-0">
                        <TrafficChart range={timeRange} />
                    </div>

                    <div className="min-w-0">
                        <ErrorChart range={timeRange} />
                    </div>

                </div>

            </section>


            {/* Service Monitoring */}
            <section className="min-w-0">

                <div className="mb-5">

                    <div className="flex items-center gap-2">

                        <Server
                            size={19}
                            className="text-indigo-400"
                        />

                        <h2 className="text-lg font-semibold text-white">
                            Service Monitoring
                        </h2>

                    </div>

                    <p className="text-slate-500 text-sm mt-1">
                        Review the performance of your monitored services.
                    </p>

                </div>


                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                    <ServiceTable range={timeRange} />
                </div>

            </section>


            {/* Alert Trends */}
            <section className="min-w-0">

                <div className="mb-5">

                    <div className="flex items-center gap-2">

                        <History
                            size={19}
                            className="text-indigo-400"
                        />

                        <h2 className="text-lg font-semibold text-white">
                            Alert Trends & History
                        </h2>

                    </div>

                    <p className="text-slate-500 text-sm mt-1">
                        Understand alert activity and identify recurring patterns.
                    </p>

                </div>


                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 sm:p-5">
                    <AlertTrends />
                </div>

            </section>


            {/* System Information */}
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6">

                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">

                    <div>
                        <h2 className="text-white font-semibold">
                            System Information
                        </h2>

                        <p className="text-slate-400 text-sm mt-2">
                            Pulse Analytics application monitoring and analytics services.
                        </p>
                    </div>


                    <div className="flex flex-wrap gap-3">

                        <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 px-4 py-3 rounded-xl">

                            <span className="w-2 h-2 rounded-full bg-green-400" />

                            <span className="text-xs text-slate-300">
                                Analytics Data Loaded
                            </span>

                        </div>

                    </div>

                </div>

            </section>


            {/* Footer */}
            <footer className="border-t border-slate-800 pt-5 flex flex-col sm:flex-row justify-between gap-2">

                <p className="text-xs text-slate-500">
                    Pulse Analytics © 2026
                </p>

                <p className="text-xs text-slate-500">
                    Real-Time Application Monitoring Platform
                </p>

            </footer>

        </div>
    );
}

export default Dashboard;
