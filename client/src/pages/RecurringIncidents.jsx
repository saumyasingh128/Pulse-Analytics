
import { useEffect, useState, useCallback } from "react";
import {
    RefreshCw,
    AlertTriangle,
    CheckCircle,
    Clock,
    Activity
} from "lucide-react";

import api from "../api/api";

const RecurringIncidents = () => {

    const [incidents, setIncidents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [detecting, setDetecting] = useState(false);
    const [error, setError] = useState("");

    const [status, setStatus] = useState("all");
    const [severity, setSeverity] = useState("all");

    const fetchIncidents = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = {};

            if (status !== "all") params.status = status;
            if (severity !== "all") params.severity = severity;

            const response = await api.get(
                "/recurring-incidents",
                { params }
            );

            setIncidents(
                response.data.data.incidents || []
            );

        } catch (err) {
            console.error(err);
            setError("Failed to load recurring incidents.");
        } finally {
            setLoading(false);
        }
    }, [status, severity]);

    useEffect(() => {
        fetchIncidents();
    }, [fetchIncidents]);

    const runDetection = async () => {
        try {
            setDetecting(true);
            setError("");

            await api.post("/recurring-incidents/detect", {});

            await fetchIncidents();

        } catch (err) {
            console.error(err);
            setError("Failed to run incident detection.");
        } finally {
            setDetecting(false);
        }
    };

    const resolveIncident = async (id) => {
        try {
            await api.patch(
                `/recurring-incidents/${id}/resolve`
            );

            await fetchIncidents();

        } catch (err) {
            console.error(err);
            setError("Failed to resolve incident.");
        }
    };

    const activeCount = incidents.filter(
        incident => incident.status === "active"
    ).length;

    const resolvedCount = incidents.filter(
        incident => incident.status === "resolved"
    ).length;

    const getSeverityColor = (severity) => {
        const colors = {
            low: "text-blue-400 bg-blue-400/10",
            medium: "text-yellow-400 bg-yellow-400/10",
            high: "text-orange-400 bg-orange-400/10",
            critical: "text-red-400 bg-red-400/10"
        };

        return colors[severity] || colors.medium;
    };

    return (
        <div className="min-h-screen bg-slate-950 text-white p-6">

            {/* Header */}
            <div className="flex flex-wrap justify-between items-center gap-4 mb-8">

                <div>
                    <h1 className="text-2xl font-bold">
                        Recurring Incidents
                    </h1>

                    <p className="text-slate-400 mt-1">
                        Monitor repeated application issues.
                    </p>
                </div>

                <button
                    onClick={runDetection}
                    disabled={detecting}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50"
                >
                    <RefreshCw
                        size={18}
                        className={detecting ? "animate-spin" : ""}
                    />

                    {detecting ? "Detecting..." : "Run Detection"}
                </button>

            </div>

            {/* Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                    <Activity className="text-indigo-400 mb-3" />

                    <p className="text-slate-400 text-sm">
                        Total Incidents
                    </p>

                    <h2 className="text-3xl font-bold mt-1">
                        {incidents.length}
                    </h2>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                    <AlertTriangle className="text-orange-400 mb-3" />

                    <p className="text-slate-400 text-sm">
                        Active Incidents
                    </p>

                    <h2 className="text-3xl font-bold mt-1">
                        {activeCount}
                    </h2>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                    <CheckCircle className="text-green-400 mb-3" />

                    <p className="text-slate-400 text-sm">
                        Resolved Incidents
                    </p>

                    <h2 className="text-3xl font-bold mt-1">
                        {resolvedCount}
                    </h2>
                </div>

            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-4 mb-6">

                <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-4 py-2"
                >
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="resolved">Resolved</option>
                </select>

                <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-4 py-2"
                >
                    <option value="all">All Severities</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                </select>

                <button
                    onClick={fetchIncidents}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 rounded-lg hover:bg-slate-700"
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>

            </div>

            {/* Error */}
            {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-lg mb-5">
                    {error}
                </div>
            )}

            {/* Incidents */}
            {loading ? (

                <div className="text-center text-slate-400 py-16">
                    Loading incidents...
                </div>

            ) : incidents.length === 0 ? (

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center">

                    <AlertTriangle
                        size={40}
                        className="mx-auto text-slate-500 mb-4"
                    />

                    <h3 className="text-lg font-semibold">
                        No recurring incidents found
                    </h3>

                    <p className="text-slate-400 mt-2">
                        Run detection to identify repeated issues.
                    </p>

                </div>

            ) : (

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

                    {incidents.map((incident) => (

                        <div
                            key={incident._id}
                            className="bg-slate-900 border border-slate-800 rounded-2xl p-5"
                        >

                            <div className="flex justify-between items-start gap-3 mb-4">

                                <div>
                                    <h3 className="font-semibold text-lg">
                                        {incident.title}
                                    </h3>

                                    <p className="text-slate-400 text-sm mt-2">
                                        {incident.description}
                                    </p>
                                </div>

                                <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${getSeverityColor(incident.severity)}`}>
                                    {incident.severity}
                                </span>

                            </div>

                            <div className="grid grid-cols-2 gap-4 mb-5">

                                <div>
                                    <p className="text-slate-500 text-xs">
                                        Occurrences
                                    </p>

                                    <p className="text-xl font-bold">
                                        {incident.occurrenceCount}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-slate-500 text-xs">
                                        Status
                                    </p>

                                    <p className={`font-semibold capitalize ${
                                        incident.status === "active"
                                            ? "text-orange-400"
                                            : "text-green-400"
                                    }`}>
                                        {incident.status}
                                    </p>
                                </div>

                            </div>

                            <div className="text-xs text-slate-500 space-y-2 mb-5">

                                <p>
                                    First seen: {
                                        incident.firstSeen
                                            ? new Date(incident.firstSeen).toLocaleString()
                                            : "N/A"
                                    }
                                </p>

                                <p>
                                    Last seen: {
                                        incident.lastSeen
                                            ? new Date(incident.lastSeen).toLocaleString()
                                            : "N/A"
                                    }
                                </p>

                            </div>

                            {incident.status === "active" && (

                                <button
                                    onClick={() => resolveIncident(incident._id)}
                                    className="w-full py-2 rounded-lg bg-green-600/15 text-green-400 hover:bg-green-600/25 transition"
                                >
                                    Mark as Resolved
                                </button>

                            )}

                        </div>

                    ))}

                </div>

            )}

        </div>
    );
};

export default RecurringIncidents;
