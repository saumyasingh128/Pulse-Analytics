
import { useCallback, useEffect, useState } from "react";
import api from "../api/api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
    Activity,
    AlertCircle,
    AlertTriangle,
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Clock3,
    Download,
    Filter,
    Layers3,
    Loader2,
    RefreshCw,
    Search,
    Server,
    ShieldCheck,
    Sparkles,
    XCircle,
    Zap
} from "lucide-react";

// Reusable section heading
const SectionHeading = ({ icon: Icon, title, description }) => (
    <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <Icon size={19} />
        </div>

        <div>
            <h2 className="font-semibold text-gray-900">{title}</h2>
            {description && (
                <p className="text-sm text-gray-500 mt-1">{description}</p>
            )}
        </div>
    </div>
);

// Reusable information item
const InfoItem = ({ label, value }) => (
    <div className="min-w-0">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">
            {label}
        </p>
        <p className="text-sm font-semibold text-gray-800 mt-1 break-words">
            {value}
        </p>
    </div>
);

const IncidentCorrelations = () => {
    const [correlations, setCorrelations] = useState([]);
    const [loading, setLoading] = useState(false);
    const [detecting, setDetecting] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Filter states
    const [status, setStatus] = useState("all");
    const [environment, setEnvironment] = useState("all");
    const [search, setSearch] = useState("");
    const [severity, setSeverity] = useState("all");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

    const [appliedFilters, setAppliedFilters] = useState({
        search: "",
        severity: "all",
        fromDate: "",
        toDate: ""
    });

    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 1
    });

    const [expandedId, setExpandedId] = useState(null);
    const [detailsId, setDetailsId] = useState(null);

    // Fetch incident correlations
    const fetchCorrelations = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/incident-correlations", {
                params: {
                    status,
                    environment,
                    severity: appliedFilters.severity,
                    search: appliedFilters.search,
                    fromDate: appliedFilters.fromDate,
                    toDate: appliedFilters.toDate,
                    page: currentPage,
                    limit: pageSize
                }
            });

            const result = response.data.data;

            setCorrelations(
                Array.isArray(result)
                    ? result
                    : result?.correlations || []
            );

            setPagination(
                result?.pagination || {
                    total: Array.isArray(result) ? result.length : 0,
                    page: currentPage,
                    limit: pageSize,
                    totalPages: 1
                }
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to fetch incident correlations."
            );
        } finally {
            setLoading(false);
        }
    }, [
        status,
        environment,
        appliedFilters,
        currentPage,
        pageSize
    ]);

    useEffect(() => {
        fetchCorrelations();
    }, [fetchCorrelations]);

    // Apply filters
    const handleApplyFilters = () => {
        if (fromDate && toDate && fromDate > toDate) {
            setError("From Date cannot be later than To Date.");
            return;
        }

        setError("");
        setCurrentPage(1);

        setAppliedFilters({
            search: search.trim(),
            severity,
            fromDate,
            toDate
        });
    };

    // Reset filters
    const handleResetFilters = () => {
        setSearch("");
        setSeverity("all");
        setFromDate("");
        setToDate("");
        setStatus("all");
        setEnvironment("all");
        setError("");
        setCurrentPage(1);

        setAppliedFilters({
            search: "",
            severity: "all",
            fromDate: "",
            toDate: ""
        });
    };

    // Run correlation detection
    const runDetection = async () => {
        try {
            setDetecting(true);
            setError("");
            setMessage("");

            const response = await api.post(
                "/incident-correlations/detect"
            );

            setMessage(
                response.data.message ||
                "Incident correlation detection completed."
            );

            await fetchCorrelations();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to run incident correlation detection."
            );
        } finally {
            setDetecting(false);
        }
    };

    // Resolve or reopen correlation
    const updateCorrelationStatus = async (id, action) => {
        const actionText = action === "resolve" ? "resolve" : "reopen";

        const confirmed = window.confirm(
            `Are you sure you want to ${actionText} this correlation?`
        );

        if (!confirmed) return;

        try {
            setError("");
            setMessage("");

            const response = await api.patch(
                `/incident-correlations/${id}/${action}`
            );

            setMessage(
                response.data.message ||
                `Correlation ${actionText}d successfully.`
            );

            await fetchCorrelations();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                `Failed to ${actionText} correlation.`
            );
        }
    };

    // Format dates
    const formatDate = (date) => {
        if (!date) return "N/A";

        const parsedDate = new Date(date);

        return Number.isNaN(parsedDate.getTime())
            ? "N/A"
            : parsedDate.toLocaleString();
    };

    // Sort alerts chronologically
    const getTimelineAlerts = (alerts = []) => {
        return [...alerts].sort((a, b) => {
            const dateA = new Date(a.createdAt).getTime();
            const dateB = new Date(b.createdAt).getTime();

            return (
                (Number.isNaN(dateA) ? 0 : dateA) -
                (Number.isNaN(dateB) ? 0 : dateB)
            );
        });
    };

    // Severity badge styling
    const getSeverityColor = (value) => {
        switch (value?.toLowerCase()) {
            case "critical":
                return "bg-red-50 text-red-700 ring-red-200";
            case "high":
                return "bg-orange-50 text-orange-700 ring-orange-200";
            case "medium":
                return "bg-amber-50 text-amber-700 ring-amber-200";
            case "low":
                return "bg-emerald-50 text-emerald-700 ring-emerald-200";
            default:
                return "bg-gray-100 text-gray-600 ring-gray-200";
        }
    };

    // Status badge styling
    const getStatusColor = (value) => {
        return value?.toLowerCase() === "resolved"
            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
            : "bg-blue-50 text-blue-700 ring-blue-200";
    };

    // Export correlation PDF
    const exportCorrelationPDF = (correlation) => {
        const doc = new jsPDF();

        doc.setFontSize(18);
        doc.text("Pulse Analytics", 14, 20);

        doc.setFontSize(14);
        doc.text("Incident Correlation Report", 14, 30);

        doc.setFontSize(10);

        const details = [
            ["Correlation ID", correlation._id || "N/A"],
            ["Severity", correlation.severity || "N/A"],
            ["Status", correlation.status || "N/A"],
            ["Environment", correlation.environment || "N/A"],
            ["Occurrences", String(correlation.occurrenceCount ?? 0)],
            ["Affected Services", correlation.services?.join(", ") || "N/A"],
            ["First Seen", formatDate(correlation.firstSeen)],
            ["Last Seen", formatDate(correlation.lastSeen)]
        ];

        autoTable(doc, {
            startY: 38,
            head: [["Field", "Details"]],
            body: details,
            theme: "grid",
            styles: { fontSize: 9 }
        });

        const alerts = getTimelineAlerts(correlation.alerts || []);

        const alertRows = alerts.map((alert) => [
            alert.type || "N/A",
            alert.severity || "N/A",
            alert.service || "N/A",
            alert.environment || "N/A",
            alert.message || "N/A",
            formatDate(alert.createdAt)
        ]);

        let nextY = doc.lastAutoTable.finalY + 12;

        doc.setFontSize(13);
        doc.text("Associated Alerts and Incident Timeline", 14, nextY);

        autoTable(doc, {
            startY: nextY + 5,
            head: [[
                "Alert Type",
                "Severity",
                "Service",
                "Environment",
                "Message",
                "Created At"
            ]],
            body: alertRows,
            theme: "grid",
            styles: {
                fontSize: 7,
                cellPadding: 2,
                overflow: "linebreak"
            },
            columnStyles: {
                4: { cellWidth: 55 }
            },
            didDrawPage: () => {
                doc.setFontSize(8);
                doc.text(
                    "Generated by Pulse Analytics",
                    14,
                    doc.internal.pageSize.height - 10
                );
            }
        });

        doc.save(`incident-correlation-${correlation._id}.pdf`);
    };

    // Current page counts
    const activeOnPage = correlations.filter(
        (item) => item.status?.toLowerCase() !== "resolved"
    ).length;

    const resolvedOnPage = correlations.filter(
        (item) => item.status?.toLowerCase() === "resolved"
    ).length;

    const totalPages = Math.max(1, pagination.totalPages || 1);

    const hasActiveFilters =
        status !== "all" ||
        environment !== "all" ||
        appliedFilters.search !== "" ||
        appliedFilters.severity !== "all" ||
        appliedFilters.fromDate !== "" ||
        appliedFilters.toDate !== "";

    return (
        <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 lg:p-8 space-y-7">

            {/* Page Header */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-indigo-950 to-indigo-800 p-6 sm:p-8 shadow-lg">
                <div className="absolute -right-10 -top-16 h-64 w-64 rounded-full bg-indigo-400/10 blur-3xl" />
                <div className="absolute right-1/4 -bottom-24 h-52 w-52 rounded-full bg-blue-400/10 blur-3xl" />

                <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                    <div>
                        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/10 px-3 py-1.5 text-xs font-medium text-indigo-100 mb-4">
                            <Activity size={14} />
                            Incident Intelligence
                        </div>

                        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                            Incident Correlations
                        </h1>

                        <p className="text-indigo-100/80 mt-2 max-w-xl text-sm sm:text-base leading-relaxed">
                            Identify connected incidents, investigate affected
                            services, and manage recurring problems from one place.
                        </p>
                    </div>

                    <button
                        onClick={runDetection}
                        disabled={detecting}
                        className="inline-flex items-center justify-center gap-2.5 bg-white text-indigo-800 hover:bg-indigo-50 px-5 py-3 rounded-xl font-semibold text-sm shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {detecting ? (
                            <Loader2 size={18} className="animate-spin" />
                        ) : (
                            <Zap size={18} />
                        )}

                        {detecting
                            ? "Detecting Incidents..."
                            : "Run Correlation Detection"}
                    </button>
                </div>
            </div>

            {/* Notifications */}
            {message && (
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
                    <CheckCircle2 size={20} className="shrink-0 mt-0.5" />
                    <p className="text-sm font-medium flex-1">{message}</p>
                    <button
                        onClick={() => setMessage("")}
                        className="text-emerald-600 hover:text-emerald-800"
                        aria-label="Dismiss success message"
                    >
                        <XCircle size={18} />
                    </button>
                </div>
            )}

            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
                    <AlertCircle size={20} className="shrink-0 mt-0.5" />
                    <p className="text-sm font-medium flex-1">{error}</p>
                    <button
                        onClick={() => setError("")}
                        className="text-red-500 hover:text-red-700"
                        aria-label="Dismiss error message"
                    >
                        <XCircle size={18} />
                    </button>
                </div>
            )}

            {/* Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
                            <Layers3 size={21} />
                        </div>
                        <span className="text-xs font-medium text-gray-400">
                            All matching results
                        </span>
                    </div>

                    <p className="text-3xl font-bold text-gray-900 mt-4">
                        {pagination.total}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                        Total Correlations
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
                            <Activity size={21} />
                        </div>
                        <span className="text-xs font-medium text-gray-400">
                            Current page
                        </span>
                    </div>

                    <p className="text-3xl font-bold text-gray-900 mt-4">
                        {activeOnPage}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                        Active Correlations
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
                            <ShieldCheck size={21} />
                        </div>
                        <span className="text-xs font-medium text-gray-400">
                            Current page
                        </span>
                    </div>

                    <p className="text-3xl font-bold text-gray-900 mt-4">
                        {resolvedOnPage}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                        Resolved Correlations
                    </p>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

                <div className="p-5 sm:p-6 border-b border-slate-100">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <SectionHeading
                            icon={Filter}
                            title="Search & Filter Correlations"
                            description="Narrow down incidents using multiple filters."
                        />

                        {hasActiveFilters && (
                            <span className="self-start sm:self-auto rounded-full bg-indigo-50 text-indigo-700 px-3 py-1 text-xs font-semibold">
                                Filters applied
                            </span>
                        )}
                    </div>
                </div>

                <div className="p-5 sm:p-6 space-y-5">

                    {/* Search */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Search by Service Name or Correlation ID
                        </label>

                        <div className="relative">
                            <Search
                                size={18}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                            />

                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") handleApplyFilters();
                                }}
                                placeholder="Search service or correlation ID..."
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3 pl-11 pr-4 text-sm text-gray-800 placeholder:text-gray-400 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                            />
                        </div>
                    </div>

                    {/* Filter Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Status
                            </label>

                            <div className="relative">
                                <select
                                    value={status}
                                    onChange={(e) => {
                                        setStatus(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3.5 py-3 pr-10 text-sm text-gray-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                >
                                    <option value="all">All Statuses</option>
                                    <option value="active">Active</option>
                                    <option value="resolved">Resolved</option>
                                </select>
                                <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Environment
                            </label>

                            <div className="relative">
                                <select
                                    value={environment}
                                    onChange={(e) => {
                                        setEnvironment(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3.5 py-3 pr-10 text-sm text-gray-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                >
                                    <option value="all">All Environments</option>
                                    <option value="development">Development</option>
                                    <option value="staging">Staging</option>
                                    <option value="production">Production</option>
                                </select>
                                <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Severity
                            </label>

                            <div className="relative">
                                <select
                                    value={severity}
                                    onChange={(e) => setSeverity(e.target.value)}
                                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3.5 py-3 pr-10 text-sm text-gray-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                >
                                    <option value="all">All Severities</option>
                                    <option value="critical">Critical</option>
                                    <option value="high">High</option>
                                    <option value="medium">Medium</option>
                                    <option value="low">Low</option>
                                </select>
                                <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                From Date
                            </label>

                            <div className="relative">
                                <CalendarDays
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                                />
                                <input
                                    type="date"
                                    value={fromDate}
                                    max={toDate || undefined}
                                    onChange={(e) => setFromDate(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm text-gray-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                To Date
                            </label>

                            <div className="relative">
                                <CalendarDays
                                    size={17}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                                />
                                <input
                                    type="date"
                                    value={toDate}
                                    min={fromDate || undefined}
                                    onChange={(e) => setToDate(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm text-gray-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                />
                            </div>
                        </div>

                    </div>

                    {/* Filter Actions */}
                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                        <button
                            onClick={handleApplyFilters}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 text-sm font-semibold shadow-sm transition"
                        >
                            <Filter size={17} />
                            Apply Filters
                        </button>

                        <button
                            onClick={handleResetFilters}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-gray-700 px-5 py-3 text-sm font-semibold transition"
                        >
                            <RefreshCw size={16} />
                            Reset Filters
                        </button>
                    </div>
                </div>
            </div>

            {/* Correlation List Heading */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold text-gray-900">
                        Detected Correlations
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                        Review related alerts and investigate affected services.
                    </p>
                </div>

                <button
                    onClick={fetchCorrelations}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-slate-50 transition disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            {/* Loading State */}
            {loading ? (
                <div className="bg-white border border-slate-200 rounded-2xl py-16 flex flex-col items-center justify-center">
                    <Loader2 size={32} className="animate-spin text-indigo-600" />
                    <p className="text-sm font-medium text-gray-700 mt-4">
                        Loading incident correlations...
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                        Fetching the latest incident data
                    </p>
                </div>
            ) : correlations.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl py-16 px-5 text-center shadow-sm">
                    <div className="mx-auto w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <Layers3 size={27} />
                    </div>

                    <h3 className="text-lg font-semibold text-gray-900 mt-4">
                        No correlations found
                    </h3>

                    <p className="text-sm text-gray-500 max-w-md mx-auto mt-2">
                        There are no incident correlations matching your current
                        filters. Try changing the filters or running detection.
                    </p>

                    <button
                        onClick={handleResetFilters}
                        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                        <RefreshCw size={15} />
                        Clear filters
                    </button>
                </div>
            ) : (

                <div className="space-y-5">

                    {correlations.map((correlation) => (
                        <div
                            key={correlation._id}
                            className="bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow overflow-hidden"
                        >

                            {/* Correlation Card */}
                            <div className="p-5 sm:p-6">

                                <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-5">

                                    <div className="flex-1 min-w-0 space-y-4">

                                        {/* Badges */}
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset capitalize ${getSeverityColor(correlation.severity)}`}>
                                                <AlertTriangle size={13} />
                                                {correlation.severity || "Unknown"}
                                            </span>

                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset capitalize ${getStatusColor(correlation.status)}`}>
                                                {correlation.status?.toLowerCase() === "resolved" ? (
                                                    <CheckCircle2 size={13} />
                                                ) : (
                                                    <Activity size={13} />
                                                )}
                                                {correlation.status || "Active"}
                                            </span>

                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 capitalize">
                                                <Server size={13} />
                                                {correlation.environment || "Unknown"}
                                            </span>
                                        </div>

                                        {/* Services and Description */}
                                        <div>
                                            <h3 className="text-lg sm:text-xl font-bold text-gray-900 break-words">
                                                {Array.isArray(correlation.services)
                                                    ? correlation.services.join("  •  ")
                                                    : "Related services"}
                                            </h3>

                                            <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                                                {correlation.message ||
                                                    correlation.description ||
                                                    "Correlated incidents detected across services."}
                                            </p>
                                        </div>

                                        {/* Metrics */}
                                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-100 pt-4">

                                            <InfoItem
                                                label="Occurrences"
                                                value={correlation.occurrenceCount ?? 0}
                                            />

                                            <InfoItem
                                                label="Associated Alerts"
                                                value={correlation.alerts?.length ?? 0}
                                            />

                                            <InfoItem
                                                label="First Seen"
                                                value={formatDate(correlation.firstSeen)}
                                            />

                                            <InfoItem
                                                label="Last Seen"
                                                value={formatDate(correlation.lastSeen)}
                                            />

                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex flex-wrap xl:flex-col gap-2 xl:min-w-[145px]">

                                        <button
                                            onClick={() =>
                                                setDetailsId(
                                                    detailsId === correlation._id
                                                        ? null
                                                        : correlation._id
                                                )
                                            }
                                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition"
                                        >
                                            <Activity size={15} />
                                            {detailsId === correlation._id
                                                ? "Hide Details"
                                                : "View Details"}
                                        </button>

                                        <button
                                            onClick={() =>
                                                setExpandedId(
                                                    expandedId === correlation._id
                                                        ? null
                                                        : correlation._id
                                                )
                                            }
                                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-700 hover:bg-slate-50 transition"
                                        >
                                            <Layers3 size={15} />
                                            {expandedId === correlation._id
                                                ? "Hide Alerts"
                                                : "View Alerts"}
                                        </button>

                                        <button
                                            onClick={() => exportCorrelationPDF(correlation)}
                                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-700 hover:bg-slate-50 transition"
                                        >
                                            <Download size={15} />
                                            Export PDF
                                        </button>

                                        {correlation.status?.toLowerCase() === "resolved" ? (
                                            <button
                                                onClick={() =>
                                                    updateCorrelationStatus(
                                                        correlation._id,
                                                        "reopen"
                                                    )
                                                }
                                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
                                            >
                                                <RefreshCw size={15} />
                                                Reopen
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() =>
                                                    updateCorrelationStatus(
                                                        correlation._id,
                                                        "resolve"
                                                    )
                                                }
                                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                                            >
                                                <CheckCircle2 size={15} />
                                                Resolve
                                            </button>
                                        )}

                                    </div>
                                </div>
                            </div>

                            {/* Detailed Correlation View */}
                            {detailsId === correlation._id && (
                                <div className="border-t border-slate-200 bg-slate-50/70 p-5 sm:p-6 space-y-7">

                                    {/* Correlation Details */}
                                    <section>
                                        <SectionHeading
                                            icon={Activity}
                                            title="Correlation Details"
                                            description="Overview of this detected correlation."
                                        />

                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">

                                            <div className="bg-white border border-slate-200 rounded-xl p-4">
                                                <InfoItem
                                                    label="Correlation ID"
                                                    value={correlation._id}
                                                />
                                            </div>

                                            <div className="bg-white border border-slate-200 rounded-xl p-4">
                                                <InfoItem
                                                    label="Severity"
                                                    value={correlation.severity || "Unknown"}
                                                />
                                            </div>

                                            <div className="bg-white border border-slate-200 rounded-xl p-4">
                                                <InfoItem
                                                    label="Current Status"
                                                    value={correlation.status || "Active"}
                                                />
                                            </div>

                                            <div className="bg-white border border-slate-200 rounded-xl p-4">
                                                <InfoItem
                                                    label="Environment"
                                                    value={correlation.environment || "Unknown"}
                                                />
                                            </div>

                                            <div className="bg-white border border-slate-200 rounded-xl p-4">
                                                <InfoItem
                                                    label="Total Occurrences"
                                                    value={correlation.occurrenceCount ?? 0}
                                                />
                                            </div>

                                            <div className="bg-white border border-slate-200 rounded-xl p-4">
                                                <InfoItem
                                                    label="Associated Alerts"
                                                    value={correlation.alerts?.length ?? 0}
                                                />
                                            </div>
                                        </div>
                                    </section>

                                    {/* Affected Services */}
                                    <section>
                                        <SectionHeading
                                            icon={Server}
                                            title="Affected Services"
                                            description="Services associated with this correlation."
                                        />

                                        <div className="flex flex-wrap gap-2 mt-4">
                                            {correlation.services?.length ? (
                                                correlation.services.map((service) => (
                                                    <span
                                                        key={service}
                                                        className="inline-flex items-center gap-2 rounded-lg border border-indigo-100 bg-white px-3 py-2 text-sm font-medium text-indigo-700"
                                                    >
                                                        <Server size={14} />
                                                        {service}
                                                    </span>
                                                ))
                                            ) : (
                                                <p className="text-sm text-gray-500">
                                                    No service details available.
                                                </p>
                                            )}
                                        </div>
                                    </section>

                                    {/* Correlation Time Information */}
                                    <section>
                                        <SectionHeading
                                            icon={Clock3}
                                            title="Correlation Time Information"
                                            description="When this correlation was first and most recently detected."
                                        />

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">

                                            <div className="bg-white border border-slate-200 rounded-xl p-4">
                                                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">
                                                    First Detected
                                                </p>
                                                <p className="text-sm font-semibold text-gray-800 mt-2">
                                                    {formatDate(correlation.firstSeen)}
                                                </p>
                                            </div>

                                            <div className="bg-white border border-slate-200 rounded-xl p-4">
                                                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">
                                                    Most Recently Detected
                                                </p>
                                                <p className="text-sm font-semibold text-gray-800 mt-2">
                                                    {formatDate(correlation.lastSeen)}
                                                </p>
                                            </div>

                                        </div>
                                    </section>

                                    {/* Incident Timeline */}
                                    <section>
                                        <SectionHeading
                                            icon={CalendarDays}
                                            title="Incident Timeline"
                                            description="Chronological sequence of alerts connected to this incident."
                                        />

                                        {!correlation.alerts?.length ? (
                                            <div className="mt-4 rounded-xl bg-white border border-slate-200 p-5 text-center text-sm text-gray-500">
                                                No timeline events available.
                                            </div>
                                        ) : (
                                            <div className="relative ml-2 mt-5 border-l-2 border-indigo-200 space-y-5">
                                                {getTimelineAlerts(correlation.alerts).map(
                                                    (alert, index) => (
                                                        <div
                                                            key={alert._id || index}
                                                            className="relative pl-6"
                                                        >
                                                            <div className="absolute -left-[9px] top-5 h-4 w-4 rounded-full border-[3px] border-white bg-indigo-500 shadow-sm" />

                                                            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">

                                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                                    <div className="flex items-center gap-2">
                                                                        <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                                                                            <AlertCircle size={16} />
                                                                        </div>
                                                                        <p className="font-semibold text-gray-900">
                                                                            {alert.type || "Alert"}
                                                                        </p>
                                                                    </div>

                                                                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset capitalize ${getSeverityColor(alert.severity)}`}>
                                                                        {alert.severity || "Unknown"}
                                                                    </span>
                                                                </div>

                                                                <p className="text-sm text-gray-600 mt-3 leading-relaxed">
                                                                    {alert.message || "No message available."}
                                                                </p>

                                                                <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-xs text-gray-500">
                                                                    <span className="inline-flex items-center gap-1.5">
                                                                        <Server size={13} />
                                                                        {alert.service || "N/A"}
                                                                    </span>

                                                                    <span className="inline-flex items-center gap-1.5 capitalize">
                                                                        <Layers3 size={13} />
                                                                        {alert.environment || "N/A"}
                                                                    </span>

                                                                    <span className="inline-flex items-center gap-1.5">
                                                                        <Clock3 size={13} />
                                                                        {formatDate(alert.createdAt)}
                                                                    </span>
                                                                </div>

                                                                {alert.resolvedAt && (
                                                                    <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-emerald-700 flex items-center gap-2">
                                                                        <CheckCircle2 size={14} />
                                                                        Resolved: {formatDate(alert.resolvedAt)}
                                                                    </div>
                                                                )}

                                                            </div>
                                                        </div>
                                                    )
                                                )}
                                            </div>
                                        )}
                                    </section>
                                </div>
                            )}

                            {/* Associated Alerts Section */}
                            {expandedId === correlation._id && (
                                <div className="border-t border-slate-200 bg-slate-50/70 p-5 sm:p-6">

                                    <SectionHeading
                                        icon={Layers3}
                                        title="Associated Alerts"
                                        description="All alerts included in this correlation."
                                    />

                                    {!correlation.alerts?.length ? (
                                        <div className="mt-4 rounded-xl bg-white border border-slate-200 p-5 text-center text-sm text-gray-500">
                                            No associated alert details available.
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mt-4">

                                            {correlation.alerts.map((alert, index) => (
                                                <div
                                                    key={alert._id || index}
                                                    className="rounded-xl border border-slate-200 bg-white p-4 hover:border-indigo-200 transition"
                                                >
                                                    <div className="flex items-center justify-between gap-3">
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            <div className="rounded-lg bg-amber-50 p-2 text-amber-600 shrink-0">
                                                                <AlertTriangle size={16} />
                                                            </div>

                                                            <p className="font-semibold text-gray-800 truncate">
                                                                {alert.type || "Alert"}
                                                            </p>
                                                        </div>

                                                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset capitalize ${getSeverityColor(alert.severity)}`}>
                                                            {alert.severity || "Unknown"}
                                                        </span>
                                                    </div>

                                                    <p className="text-sm text-gray-600 mt-3 leading-relaxed">
                                                        {alert.message || "No alert message available."}
                                                    </p>

                                                    <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-500">
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <Server size={13} />
                                                            {alert.service || "N/A"}
                                                        </span>

                                                        {alert.createdAt && (
                                                            <span className="inline-flex items-center gap-1.5">
                                                                <Clock3 size={13} />
                                                                {formatDate(alert.createdAt)}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}

                                        </div>
                                    )}
                                </div>
                            )}

                        </div>
                    ))}

                </div>
            )}

            {/* Pagination */}
            {!loading && correlations.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4 sm:p-5">

                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">

                        <div>
                            <p className="text-sm font-semibold text-gray-800">
                                Showing{" "}
                                {((currentPage - 1) * pageSize) + 1}
                                {" "}to{" "}
                                {Math.min(currentPage * pageSize, pagination.total)}
                                {" "}of{" "}
                                {pagination.total} correlations
                            </p>

                            <p className="text-xs text-gray-400 mt-1">
                                Navigate through your incident results
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">

                            <label
                                htmlFor="correlation-page-size"
                                className="text-sm text-gray-500"
                            >
                                Rows per page
                            </label>

                            <select
                                id="correlation-page-size"
                                value={pageSize}
                                onChange={(e) => {
                                    setPageSize(Number(e.target.value));
                                    setCurrentPage(1);
                                }}
                                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                            >
                                <option value={5}>5</option>
                                <option value={10}>10</option>
                                <option value={20}>20</option>
                                <option value={50}>50</option>
                            </select>

                            <div className="flex items-center gap-2">

                                <button
                                    onClick={() =>
                                        setCurrentPage((prev) => Math.max(1, prev - 1))
                                    }
                                    disabled={currentPage <= 1}
                                    className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-slate-200 text-gray-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                                    aria-label="Previous page"
                                >
                                    <ChevronLeft size={18} />
                                </button>

                                <span className="text-sm font-medium text-gray-700 whitespace-nowrap px-1">
                                    Page {pagination.page || currentPage} of {totalPages}
                                </span>

                                <button
                                    onClick={() =>
                                        setCurrentPage((prev) =>
                                            Math.min(totalPages, prev + 1)
                                        )
                                    }
                                    disabled={currentPage >= totalPages}
                                    className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-slate-200 text-gray-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                                    aria-label="Next page"
                                >
                                    <ChevronRight size={18} />
                                </button>

                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-400 pt-1">
                <p>Pulse Analytics · Incident Correlation Management</p>
                <p className="inline-flex items-center gap-1.5">
                    <Sparkles size={13} />
                    Monitor. Correlate. Resolve.
                </p>
            </div>

        </div>
    );
};

export default IncidentCorrelations;
