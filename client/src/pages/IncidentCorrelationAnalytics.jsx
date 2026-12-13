
import { useEffect, useState } from "react";
import api from "../api/api";

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
    Legend
} from "recharts";

import {
    Activity,
    AlertTriangle,
    CheckCircle2,
    RefreshCw,
    Filter,
    Server,
    TrendingUp,
    Layers,
    RotateCcw
} from "lucide-react";


const COLORS = [
    "#818cf8",
    "#f87171",
    "#fbbf24",
    "#34d399",
    "#a78bfa"
];


const chartTooltipStyle = {
    backgroundColor: "#0f172a",
    border: "1px solid #334155",
    borderRadius: "12px",
    color: "#fff",
    padding: "10px 14px"
};


const axisStyle = {
    fill: "#94a3b8",
    fontSize: 11
};


const IncidentCorrelationAnalytics = () => {

    const [analytics, setAnalytics] = useState(null);

    const [environment, setEnvironment] = useState("all");
    const [severity, setSeverity] = useState("all");
    const [days, setDays] = useState("7");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");


    const fetchAnalytics = async (filters = {
        environment,
        severity,
        days
    }) => {

        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                "/incident-correlations/analytics",
                {
                    params: {
                        environment: filters.environment,
                        severity: filters.severity,
                        days: filters.days
                    }
                }
            );

            setAnalytics(response.data.data);

        } catch (err) {
            console.error("Correlation Analytics Error:", err);

            setError(
                err.response?.data?.message ||
                "Failed to fetch incident correlation analytics."
            );

        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        fetchAnalytics();
    }, []);


    const handleReset = () => {

        const defaultFilters = {
            environment: "all",
            severity: "all",
            days: "7"
        };

        setEnvironment(defaultFilters.environment);
        setSeverity(defaultFilters.severity);
        setDays(defaultFilters.days);

        fetchAnalytics(defaultFilters);
    };


    const summary = analytics?.summary || {
        totalCorrelations: 0,
        activeCorrelations: 0,
        resolvedCorrelations: 0
    };


    const trendData = analytics?.correlationTrends || [];
    const severityData = analytics?.severityDistribution || [];
    const environmentData = analytics?.environmentDistribution || [];
    const serviceData = analytics?.topServices || [];


    const summaryCards = [
        {
            title: "Total Correlations",
            value: summary.totalCorrelations,
            description: "All detected correlations",
            icon: Activity,
            color: "text-indigo-400",
            background: "bg-indigo-500/10",
            border: "border-indigo-500/20"
        },
        {
            title: "Active Correlations",
            value: summary.activeCorrelations,
            description: "Currently unresolved",
            icon: AlertTriangle,
            color: "text-orange-400",
            background: "bg-orange-500/10",
            border: "border-orange-500/20"
        },
        {
            title: "Resolved Correlations",
            value: summary.resolvedCorrelations,
            description: "Successfully resolved",
            icon: CheckCircle2,
            color: "text-emerald-400",
            background: "bg-emerald-500/10",
            border: "border-emerald-500/20"
        }
    ];


    const formatDate = (date) => {
        if (!date) return "";

        const parsed = new Date(`${date}T00:00:00`);

        if (Number.isNaN(parsed.getTime())) return date;

        return parsed.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short"
        });
    };


    const SectionHeading = ({ title, description, icon: Icon }) => (
        <div className="flex items-start gap-3 mb-5">

            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                <Icon size={19} className="text-indigo-400" />
            </div>

            <div>
                <h2 className="text-white font-semibold text-base sm:text-lg">
                    {title}
                </h2>

                <p className="text-slate-500 text-xs sm:text-sm mt-1">
                    {description}
                </p>
            </div>

        </div>
    );


    const ChartCard = ({ title, description, children }) => (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 min-w-0">

            <div className="mb-5">
                <h3 className="text-white font-semibold">
                    {title}
                </h3>

                <p className="text-slate-500 text-xs mt-1">
                    {description}
                </p>
            </div>

            {children}

        </div>
    );


    const EmptyState = ({ message }) => (
        <div className="h-64 flex flex-col items-center justify-center gap-3">

            <div className="p-4 rounded-xl bg-slate-800">
                <Activity size={25} className="text-slate-500" />
            </div>

            <p className="text-slate-400 text-sm text-center">
                {message}
            </p>

        </div>
    );


    return (

        <div className="min-h-screen w-full min-w-0 p-3 sm:p-5 lg:p-7 space-y-7">

            {/* Page Header */}
            <section className="relative overflow-hidden rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 p-5 sm:p-7">

                <div className="absolute -top-24 -right-16 w-72 h-72 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

                <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-5">

                    <div>

                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 mb-4">

                            <TrendingUp size={14} className="text-indigo-400" />

                            <span className="text-indigo-300 text-xs font-semibold uppercase tracking-wider">
                                Correlation Intelligence
                            </span>

                        </div>

                        <h1 className="text-2xl sm:text-3xl font-bold text-white">
                            Incident Correlation Analytics
                        </h1>

                        <p className="text-slate-400 text-sm mt-3 max-w-xl leading-relaxed">
                            Understand incident relationships, monitor service
                            dependencies, and analyze correlation patterns.
                        </p>

                    </div>


                    <button
                        onClick={() => fetchAnalytics()}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold transition shadow-lg shadow-indigo-950/30"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />

                        {loading ? "Refreshing..." : "Refresh Analytics"}
                    </button>

                </div>


                <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-3 mt-7">

                    <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4">
                        <p className="text-xs text-slate-400 mb-2">
                            Analysis
                        </p>

                        <p className="text-sm text-white font-semibold">
                            Incident relationships
                        </p>
                    </div>

                    <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4">
                        <p className="text-xs text-slate-400 mb-2">
                            Monitoring
                        </p>

                        <p className="text-sm text-white font-semibold">
                            Multi-service incidents
                        </p>
                    </div>

                    <div className="bg-slate-950/40 border border-white/5 rounded-xl p-4">
                        <p className="text-xs text-slate-400 mb-2">
                            Insights
                        </p>

                        <p className="text-sm text-white font-semibold">
                            Correlation patterns
                        </p>
                    </div>

                </div>

            </section>


            {/* Filters */}
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5">

                <SectionHeading
                    title="Filter Analytics"
                    description="Customize the data displayed in your analytics."
                    icon={Filter}
                />


                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">

                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-2">
                            Environment
                        </label>

                        <select
                            value={environment}
                            onChange={(e) => setEnvironment(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-3 text-sm outline-none focus:border-indigo-500"
                        >
                            <option value="all">All Environments</option>
                            <option value="development">Development</option>
                            <option value="staging">Staging</option>
                            <option value="production">Production</option>
                        </select>
                    </div>


                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-2">
                            Severity
                        </label>

                        <select
                            value={severity}
                            onChange={(e) => setSeverity(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-3 text-sm outline-none focus:border-indigo-500"
                        >
                            <option value="all">All Severities</option>
                            <option value="critical">Critical</option>
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                        </select>
                    </div>


                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-2">
                            Time Period
                        </label>

                        <select
                            value={days}
                            onChange={(e) => setDays(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-3 text-sm outline-none focus:border-indigo-500"
                        >
                            <option value="7">Last 7 Days</option>
                            <option value="30">Last 30 Days</option>
                            <option value="all">All Time</option>
                        </select>
                    </div>

                </div>


                <div className="flex flex-col sm:flex-row justify-end gap-3 mt-5">

                    <button
                        onClick={handleReset}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 text-sm transition disabled:opacity-50"
                    >
                        <RotateCcw size={15} />
                        Reset Filters
                    </button>

                    <button
                        onClick={() => fetchAnalytics()}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition disabled:opacity-50"
                    >
                        <Filter size={15} />
                        Apply Filters
                    </button>

                </div>

            </section>


            {/* Error State */}
            {error && (

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-red-500/10 border border-red-500/20 rounded-xl p-4">

                    <div className="flex items-center gap-3">

                        <AlertTriangle
                            size={20}
                            className="text-red-400 shrink-0"
                        />

                        <p className="text-sm text-red-300">
                            {error}
                        </p>

                    </div>

                    <button
                        onClick={() => fetchAnalytics()}
                        disabled={loading}
                        className="text-sm text-red-300 hover:text-white underline"
                    >
                        Try Again
                    </button>

                </div>

            )}


            {/* Loading State */}
            {loading && !analytics ? (

                <div className="bg-slate-900 border border-slate-800 rounded-2xl min-h-80 flex flex-col items-center justify-center gap-4">

                    <RefreshCw
                        size={30}
                        className="text-indigo-400 animate-spin"
                    />

                    <p className="text-white font-medium">
                        Loading correlation analytics...
                    </p>

                    <p className="text-slate-500 text-sm">
                        Analyzing incident data
                    </p>

                </div>

            ) : (

                <>

                    {/* Overview */}
                    <section>

                        <SectionHeading
                            title="Analytics Overview"
                            description="A summary of detected and resolved incident correlations."
                            icon={Layers}
                        />


                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">

                            {summaryCards.map((card) => {

                                const Icon = card.icon;

                                return (

                                    <div
                                        key={card.title}
                                        className={`bg-slate-900 border ${card.border} rounded-2xl p-5 transition hover:bg-slate-800/80`}
                                    >

                                        <div className="flex items-center justify-between">

                                            <p className="text-sm text-slate-400">
                                                {card.title}
                                            </p>

                                            <div className={`p-3 rounded-xl ${card.background}`}>
                                                <Icon
                                                    size={20}
                                                    className={card.color}
                                                />
                                            </div>

                                        </div>


                                        <h3 className={`text-3xl font-bold mt-4 ${card.color}`}>
                                            {Number(card.value || 0).toLocaleString()}
                                        </h3>


                                        <p className="text-xs text-slate-500 mt-2">
                                            {card.description}
                                        </p>

                                    </div>

                                );
                            })}

                        </div>

                    </section>


                    {/* Correlation Trends */}
                    <section>

                        <SectionHeading
                            title="Correlation Trends"
                            description="Track how incident correlations change over time."
                            icon={TrendingUp}
                        />


                        <ChartCard
                            title="Correlation Activity"
                            description="Daily number of detected correlations"
                        >

                            {trendData.length === 0 ? (

                                <EmptyState message="No correlation trend data available." />

                            ) : (

                                <div className="w-full h-72">

                                    <ResponsiveContainer width="100%" height="100%">

                                        <LineChart
                                            data={trendData}
                                            margin={{
                                                top: 10,
                                                right: 15,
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
                                                dataKey="date"
                                                tickFormatter={formatDate}
                                                tick={axisStyle}
                                                axisLine={false}
                                                tickLine={false}
                                            />

                                            <YAxis
                                                allowDecimals={false}
                                                tick={axisStyle}
                                                axisLine={false}
                                                tickLine={false}
                                            />

                                            <Tooltip
                                                contentStyle={chartTooltipStyle}
                                                labelFormatter={formatDate}
                                            />

                                            <Line
                                                type="monotone"
                                                dataKey="count"
                                                name="Correlations"
                                                stroke="#818cf8"
                                                strokeWidth={3}
                                                dot={false}
                                                activeDot={{
                                                    r: 6,
                                                    stroke: "#818cf8",
                                                    strokeWidth: 2,
                                                    fill: "#0f172a"
                                                }}
                                            />

                                        </LineChart>

                                    </ResponsiveContainer>

                                </div>

                            )}

                        </ChartCard>

                    </section>


                    {/* Severity and Environment */}
                    <section>

                        <SectionHeading
                            title="Incident Breakdown"
                            description="Explore correlations by severity and deployment environment."
                            icon={Activity}
                        />


                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">

                            {/* Severity */}
                            <ChartCard
                                title="Severity Distribution"
                                description="Breakdown of correlations by severity level"
                            >

                                {severityData.length === 0 ? (

                                    <EmptyState message="No severity data available." />

                                ) : (

                                    <div className="w-full h-72">

                                        <ResponsiveContainer width="100%" height="100%">

                                            <PieChart>

                                                <Pie
                                                    data={severityData}
                                                    dataKey="count"
                                                    nameKey="severity"
                                                    cx="50%"
                                                    cy="48%"
                                                    innerRadius={55}
                                                    outerRadius={90}
                                                    paddingAngle={4}
                                                    label
                                                >

                                                    {severityData.map((entry, index) => (
                                                        <Cell
                                                            key={`severity-${index}`}
                                                            fill={COLORS[index % COLORS.length]}
                                                            stroke="none"
                                                        />
                                                    ))}

                                                </Pie>

                                                <Tooltip contentStyle={chartTooltipStyle} />

                                                <Legend
                                                    verticalAlign="bottom"
                                                    iconType="circle"
                                                    wrapperStyle={{
                                                        color: "#cbd5e1",
                                                        fontSize: "12px"
                                                    }}
                                                />

                                            </PieChart>

                                        </ResponsiveContainer>

                                    </div>

                                )}

                            </ChartCard>


                            {/* Environment */}
                            <ChartCard
                                title="Environment Distribution"
                                description="Correlations across deployment environments"
                            >

                                {environmentData.length === 0 ? (

                                    <EmptyState message="No environment data available." />

                                ) : (

                                    <div className="w-full h-72">

                                        <ResponsiveContainer width="100%" height="100%">

                                            <BarChart
                                                data={environmentData}
                                                margin={{
                                                    top: 10,
                                                    right: 10,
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
                                                    dataKey="environment"
                                                    tick={axisStyle}
                                                    axisLine={false}
                                                    tickLine={false}
                                                />

                                                <YAxis
                                                    allowDecimals={false}
                                                    tick={axisStyle}
                                                    axisLine={false}
                                                    tickLine={false}
                                                />

                                                <Tooltip contentStyle={chartTooltipStyle} />

                                                <Bar
                                                    dataKey="count"
                                                    name="Correlations"
                                                    fill="#818cf8"
                                                    radius={[7, 7, 0, 0]}
                                                    maxBarSize={55}
                                                />

                                            </BarChart>

                                        </ResponsiveContainer>

                                    </div>

                                )}

                            </ChartCard>

                        </div>

                    </section>


                    {/* Top Affected Services */}
                    <section>

                        <SectionHeading
                            title="Top Affected Services"
                            description="Identify services appearing most frequently in correlated incidents."
                            icon={Server}
                        />


                        <ChartCard
                            title="Service Impact Analysis"
                            description="Number of correlations associated with each service"
                        >

                            {serviceData.length === 0 ? (

                                <EmptyState message="No affected service data available." />

                            ) : (

                                <div
                                    className="w-full"
                                    style={{
                                        height: Math.max(280, serviceData.length * 55)
                                    }}
                                >

                                    <ResponsiveContainer width="100%" height="100%">

                                        <BarChart
                                            data={serviceData}
                                            layout="vertical"
                                            margin={{
                                                top: 5,
                                                right: 20,
                                                left: 10,
                                                bottom: 5
                                            }}
                                        >

                                            <CartesianGrid
                                                stroke="#334155"
                                                strokeDasharray="4 4"
                                                horizontal={false}
                                            />

                                            <XAxis
                                                type="number"
                                                allowDecimals={false}
                                                tick={axisStyle}
                                                axisLine={false}
                                                tickLine={false}
                                            />

                                            <YAxis
                                                type="category"
                                                dataKey="service"
                                                width={115}
                                                tick={axisStyle}
                                                axisLine={false}
                                                tickLine={false}
                                            />

                                            <Tooltip contentStyle={chartTooltipStyle} />

                                            <Bar
                                                dataKey="count"
                                                name="Correlations"
                                                fill="#a78bfa"
                                                radius={[0, 7, 7, 0]}
                                                maxBarSize={35}
                                            />

                                        </BarChart>

                                    </ResponsiveContainer>

                                </div>

                            )}

                        </ChartCard>

                    </section>


                    {/* Footer */}
                    <footer className="border-t border-slate-800 pt-5 flex flex-col sm:flex-row justify-between gap-2">

                        <p className="text-xs text-slate-500">
                            Pulse Analytics © 2026
                        </p>

                        <p className="text-xs text-slate-500">
                            Incident Correlation Intelligence
                        </p>

                    </footer>

                </>

            )}

        </div>
    );
};


export default IncidentCorrelationAnalytics;
