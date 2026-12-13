
import { useEffect, useState } from "react";

import {
    Search,
    Filter,
    RefreshCw,
    Eye,
    X,
    ChevronLeft,
    ChevronRight,
    Activity,
    Database,
    AlertTriangle
} from "lucide-react";

import api from "../api/api";
import socket from "../socket/socket";


const initialFilters = {
    q: "",
    service: "",
    eventType: "",
    severity: "",
    environment: "",
    method: "",
    statusCode: "",
    endpoint: "",
    from: "",
    to: ""
};


const severityStyles = {
    info: "bg-blue-500/10 text-blue-400",
    warning: "bg-amber-500/10 text-amber-400",
    error: "bg-red-500/10 text-red-400",
    critical: "bg-purple-500/10 text-purple-400"
};


function Events() {
    const [refreshKey, setRefreshKey] = useState(0);

    const [events, setEvents] = useState([]);

    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0
    });

    const [page, setPage] = useState(1);

    const [limit, setLimit] = useState(10);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [draftFilters, setDraftFilters] =
        useState(initialFilters);

    const [appliedFilters, setAppliedFilters] =
        useState(initialFilters);

    const [detail, setDetail] = useState({
        open: false,
        loading: false,
        event: null,
        error: ""
    });


    // Fetch event records whenever filters or page change
    useEffect(() => {

        let active = true;

        const fetchEvents = async () => {

            try {

                setLoading(true);
                setError("");

                const params = {
                    page,
                    limit
                };

                Object.entries(appliedFilters).forEach(
                    ([key, value]) => {

                        if (!value) return;

                        if (key === "from" || key === "to") {

                            params[key] = new Date(
                                value
                            ).toISOString();

                        } else {

                            params[key] = value;

                        }

                    }
                );

                const response = await api.get("/events", {
                    params
                });

                if (!active) return;

                setEvents(response.data.data || []);

                setPagination(response.data.pagination);

            } catch (err) {

                console.error("Event Explorer Error:", err);

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        "Unable to load events"
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        fetchEvents();

        return () => {
            active = false;
        };

    }, [page, limit, appliedFilters, refreshKey]);
    useEffect(() => {

    const handleNewEvent = (newEvent) => {

        console.log("New event received:", newEvent);

        setRefreshKey(previous => previous + 1);

    };

    socket.on("new-event", handleNewEvent);

    return () => {
        socket.off("new-event", handleNewEvent);
    };

}, []);


    // Update filter inputs
    const updateFilter = (field, value) => {

        setDraftFilters(previous => ({
            ...previous,
            [field]: value
        }));

    };


    // Apply filters
    const applyFilters = (e) => {

        e.preventDefault();

        if (
            draftFilters.from &&
            draftFilters.to &&
            new Date(draftFilters.from) >
            new Date(draftFilters.to)
        ) {
            setError("From date cannot be later than to date");
            return;
        }

        setPage(1);
        setAppliedFilters({ ...draftFilters });

    };


    // Reset filters
    const resetFilters = () => {

        setDraftFilters({ ...initialFilters });

        setAppliedFilters({ ...initialFilters });

        setPage(1);

    };


    // Open individual event details
    const viewEvent = async (id) => {

        setDetail({
            open: true,
            loading: true,
            event: null,
            error: ""
        });

        try {

            const response = await api.get(`/events/${id}`);

            setDetail({
                open: true,
                loading: false,
                event: response.data.data,
                error: ""
            });

        } catch (err) {

            setDetail({
                open: true,
                loading: false,
                event: null,
                error:
                    err.response?.data?.message ||
                    "Unable to load event details"
            });

        }

    };


    const closeDetails = () => {

        setDetail({
            open: false,
            loading: false,
            event: null,
            error: ""
        });

    };


    const totalPages = Math.max(
        pagination.totalPages || 0,
        1
    );


    // Page layout
    return (

        <div className="p-5 md:p-8 space-y-7">


            {/* Header */}

            <div className="flex flex-col sm:flex-row
                            sm:items-center justify-between gap-4">

                <div>

                    <div className="flex items-center gap-2 mb-2">

                        <span className="w-2 h-2 rounded-full
                                         bg-green-400"></span>

                        <span className="text-green-400 text-xs
                                         uppercase tracking-wider">
                            Event Monitoring
                        </span>

                    </div>

                    <h2 className="text-2xl md:text-3xl
                                   font-bold text-white">
                        Event Explorer
                    </h2>

                    <p className="text-slate-400 text-sm mt-2">
                        Search, filter and investigate application events.
                    </p>

                </div>


                <button
                    onClick={() => setPage(current => current)}
                    disabled={loading}
                    className="flex items-center justify-center
                               gap-2 bg-indigo-600 hover:bg-indigo-500
                               px-4 py-2.5 rounded-lg text-white"
                >

                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />

                    Refresh

                </button>

            </div>


            {/* Overview Cards */}

            <div className="grid grid-cols-1
                            sm:grid-cols-3 gap-5">

                <div className="bg-slate-900 border
                                border-slate-800 rounded-xl p-5">

                    <div className="flex justify-between">

                        <p className="text-sm text-slate-400">
                            Total Records
                        </p>

                        <Database size={20}
                                  className="text-indigo-400"/>

                    </div>

                    <h3 className="text-3xl text-white
                                   font-bold mt-4">
                        {pagination.total.toLocaleString()}
                    </h3>

                    <p className="text-xs text-slate-500 mt-2">
                        Matching database events
                    </p>

                </div>


                <div className="bg-slate-900 border
                                border-slate-800 rounded-xl p-5">

                    <div className="flex justify-between">

                        <p className="text-sm text-slate-400">
                            Current Page
                        </p>

                        <Activity size={20}
                                  className="text-indigo-400"/>

                    </div>

                    <h3 className="text-3xl text-white
                                   font-bold mt-4">
                        {page} / {totalPages}
                    </h3>

                    <p className="text-xs text-slate-500 mt-2">
                        Paginated event records
                    </p>

                </div>


                <div className="bg-slate-900 border
                                border-slate-800 rounded-xl p-5">

                    <div className="flex justify-between">

                        <p className="text-sm text-slate-400">
                            Records Displayed
                        </p>

                        <Filter size={20}
                                className="text-indigo-400"/>

                    </div>

                    <h3 className="text-3xl text-white
                                   font-bold mt-4">
                        {events.length}
                    </h3>

                    <p className="text-xs text-slate-500 mt-2">
                        Events on this page
                    </p>

                </div>

            </div>


            {/* Filters */}

            <form
                onSubmit={applyFilters}
                className="bg-slate-900 border
                           border-slate-800 rounded-xl p-5"
            >

                <div className="flex items-center gap-2 mb-5">

                    <Filter size={19}
                            className="text-indigo-400"/>

                    <h3 className="font-semibold text-white">
                        Search & Filters
                    </h3>

                </div>


                {/* Search */}

                <div className="relative mb-5">

                    <Search
                        size={19}
                        className="absolute left-3 top-3
                                   text-slate-400"
                    />

                    <input
                        type="text"
                        placeholder="Search service, endpoint or message..."
                        value={draftFilters.q}
                        onChange={e =>
                            updateFilter("q", e.target.value)
                        }
                        className="w-full bg-slate-800 border
                                   border-slate-700 rounded-lg
                                   py-3 pl-10 pr-4 text-white
                                   placeholder:text-slate-500
                                   outline-none focus:border-indigo-500"
                    />

                </div>


                {/* Filter fields */}

                <div className="grid grid-cols-1 sm:grid-cols-2
                                xl:grid-cols-3 gap-4">


                    {/* Service */}

                    <select
                        value={draftFilters.service}
                        onChange={e =>
                            updateFilter("service", e.target.value)
                        }
                        className="bg-slate-800 border border-slate-700
                                   rounded-lg p-3 text-white"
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


                    {/* Event Type */}

                    <select
                        value={draftFilters.eventType}
                        onChange={e =>
                            updateFilter("eventType", e.target.value)
                        }
                        className="bg-slate-800 border border-slate-700
                                   rounded-lg p-3 text-white"
                    >

                        <option value="">All Event Types</option>

                        <option value="api_request">
                            API Request
                        </option>

                        <option value="application_error">
                            Application Error
                        </option>

                        <option value="system_event">
                            System Event
                        </option>

                    </select>


                    {/* Severity */}

                    <select
                        value={draftFilters.severity}
                        onChange={e =>
                            updateFilter("severity", e.target.value)
                        }
                        className="bg-slate-800 border border-slate-700
                                   rounded-lg p-3 text-white"
                    >

                        <option value="">All Severity Levels</option>

                        <option value="info">Info</option>

                        <option value="warning">Warning</option>

                        <option value="error">Error</option>

                        <option value="critical">Critical</option>

                    </select>


                    {/* Environment */}

                    <select
                        value={draftFilters.environment}
                        onChange={e =>
                            updateFilter("environment", e.target.value)
                        }
                        className="bg-slate-800 border border-slate-700
                                   rounded-lg p-3 text-white"
                    >

                        <option value="">All Environments</option>

                        <option value="development">Development</option>

                        <option value="staging">Staging</option>

                        <option value="production">Production</option>

                    </select>


                    {/* HTTP Method */}

                    <select
                        value={draftFilters.method}
                        onChange={e =>
                            updateFilter("method", e.target.value)
                        }
                        className="bg-slate-800 border border-slate-700
                                   rounded-lg p-3 text-white"
                    >

                        <option value="">All HTTP Methods</option>

                        <option value="GET">GET</option>

                        <option value="POST">POST</option>

                        <option value="PUT">PUT</option>

                        <option value="PATCH">PATCH</option>

                        <option value="DELETE">DELETE</option>

                        <option value="OPTIONS">OPTIONS</option>

                    </select>


                    {/* Status Code */}

                    <input
                        type="number"
                        min="100"
                        max="599"
                        placeholder="HTTP status code"
                        value={draftFilters.statusCode}
                        onChange={e =>
                            updateFilter("statusCode", e.target.value)
                        }
                        className="bg-slate-800 border border-slate-700
                                   rounded-lg p-3 text-white
                                   placeholder:text-slate-500"
                    />


                    {/* Endpoint */}

                    <input
                        type="text"
                        placeholder="Endpoint e.g. /api/login"
                        value={draftFilters.endpoint}
                        onChange={e =>
                            updateFilter("endpoint", e.target.value)
                        }
                        className="bg-slate-800 border border-slate-700
                                   rounded-lg p-3 text-white
                                   placeholder:text-slate-500"
                    />


                    {/* From date */}

                    <div>

                        <label className="block text-xs text-slate-400 mb-2">
                            From
                        </label>

                        <input
                            type="datetime-local"
                            value={draftFilters.from}
                            onChange={e =>
                                updateFilter("from", e.target.value)
                            }
                            className="w-full bg-slate-800 border
                                       border-slate-700 rounded-lg
                                       p-3 text-white"
                        />

                    </div>


                    {/* To date */}

                    <div>

                        <label className="block text-xs text-slate-400 mb-2">
                            To
                        </label>

                        <input
                            type="datetime-local"
                            value={draftFilters.to}
                            onChange={e =>
                                updateFilter("to", e.target.value)
                            }
                            className="w-full bg-slate-800 border
                                       border-slate-700 rounded-lg
                                       p-3 text-white"
                        />

                    </div>

                </div>


                {/* Filter Actions */}

                <div className="flex flex-wrap gap-3 mt-5">

                    <button
                        type="submit"
                        className="bg-indigo-600 hover:bg-indigo-500
                                   px-5 py-2.5 rounded-lg text-white
                                   flex items-center gap-2"
                    >

                        <Search size={16}/>

                        Apply Filters

                    </button>


                    <button
                        type="button"
                        onClick={resetFilters}
                        className="bg-slate-800 hover:bg-slate-700
                                   px-5 py-2.5 rounded-lg text-white"
                    >

                        Reset

                    </button>

                </div>

            </form>


            {/* Events Table */}

            <section className="bg-slate-900 border
                                border-slate-800 rounded-xl p-5">


                <div className="flex flex-col sm:flex-row
                                sm:items-center justify-between gap-4 mb-5">

                    <div>

                        <h3 className="text-lg font-semibold text-white">
                            Application Event Logs
                        </h3>

                        <p className="text-sm text-slate-400 mt-1">
                            Newest events appear first.
                        </p>

                    </div>


                    <select
                        value={limit}
                        onChange={e => {
                            setLimit(Number(e.target.value));
                            setPage(1);
                        }}
                        className="bg-slate-800 border
                                   border-slate-700 rounded-lg
                                   p-2 text-white text-sm"
                    >

                        <option value={10}>10 per page</option>

                        <option value={20}>20 per page</option>

                        <option value={50}>50 per page</option>

                        <option value={100}>100 per page</option>

                    </select>

                </div>


                {error && (

                    <div className="mb-4 flex gap-2 items-center
                                    text-red-400 text-sm">
                        <AlertTriangle size={16}/>
                        {error}
                    </div>

                )}


                {loading ? (

                    <div className="py-12 text-center">

                        <RefreshCw
                            className="animate-spin text-indigo-400 mx-auto"
                        />

                        <p className="text-slate-400 mt-3">
                            Loading event records...
                        </p>

                    </div>

                ) : events.length === 0 ? (

                    <div className="py-12 text-center">

                        <Database
                            size={35}
                            className="text-slate-600 mx-auto"
                        />

                        <p className="text-slate-300 mt-3">
                            No events found.
                        </p>

                        <p className="text-slate-500 text-sm mt-1">
                            Try adjusting your filters.
                        </p>

                    </div>

                ) : (

                    <div className="overflow-x-auto">

                        <table className="w-full min-w-[950px] text-left">

                            <thead>

                                <tr className="text-xs uppercase
                                               text-slate-400
                                               border-b border-slate-700">

                                    <th className="py-4">Service</th>

                                    <th>Event Type</th>

                                    <th>Endpoint</th>

                                    <th>Status</th>

                                    <th>Severity</th>

                                    <th>Latency</th>

                                    <th>Timestamp</th>

                                    <th>Action</th>

                                </tr>

                            </thead>


                            <tbody>

                                {events.map(event => (

                                    <tr
                                        key={event._id}
                                        className="border-b border-slate-800
                                                   hover:bg-slate-800/40"
                                    >

                                        <td className="py-4 text-white
                                                       font-medium">

                                            {event.service}

                                        </td>


                                        <td className="text-slate-300 text-xs">

                                            {event.eventType}

                                        </td>


                                        <td className="text-slate-300
                                                       font-mono text-xs">

                                            {event.endpoint || "N/A"}

                                        </td>


                                        <td>

                                            <span className={
                                                `px-2 py-1 rounded text-xs ${
                                                    event.statusCode >= 500
                                                    ? "bg-red-500/10 text-red-400"
                                                    : event.statusCode >= 400
                                                    ? "bg-amber-500/10 text-amber-400"
                                                    : "bg-green-500/10 text-green-400"
                                                }`
                                            }>

                                                {event.statusCode ?? "N/A"}

                                            </span>

                                        </td>


                                        <td>

                                            <span className={
                                                `px-2 py-1 rounded-full text-xs ${
                                                    severityStyles[event.severity] ||
                                                    "bg-slate-800 text-slate-300"
                                                }`
                                            }>

                                                {event.severity}

                                            </span>

                                        </td>


                                        <td className="text-slate-300 text-sm">

                                            {event.responseTimeMs !== undefined
                                                ? `${event.responseTimeMs} ms`
                                                : "N/A"}

                                        </td>


                                        <td className="text-slate-400 text-xs">

                                            {event.timestamp
                                                ? new Date(event.timestamp)
                                                    .toLocaleString()
                                                : "N/A"}

                                        </td>


                                        <td>

                                            <button
                                                onClick={() => viewEvent(event._id)}
                                                className="flex items-center gap-1
                                                           text-indigo-400
                                                           hover:text-indigo-300
                                                           text-xs"
                                            >

                                                <Eye size={15}/>

                                                View

                                            </button>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}


                {/* Pagination */}

                <div className="flex flex-col sm:flex-row
                                items-center justify-between gap-4
                                border-t border-slate-800 mt-5 pt-5">

                    <p className="text-xs text-slate-400">

                        Showing {events.length} of {pagination.total} records

                    </p>


                    <div className="flex items-center gap-3">

                        <button
                            disabled={page <= 1 || loading}
                            onClick={() => setPage(current => current - 1)}
                            className="bg-slate-800 p-2 rounded-lg
                                       text-white disabled:opacity-30"
                            aria-label="Previous page"
                        >

                            <ChevronLeft size={18}/>

                        </button>


                        <span className="text-sm text-slate-300">

                            Page {page} of {totalPages}

                        </span>


                        <button
                            disabled={page >= totalPages || loading}
                            onClick={() => setPage(current => current + 1)}
                            className="bg-slate-800 p-2 rounded-lg
                                       text-white disabled:opacity-30"
                            aria-label="Next page"
                        >

                            <ChevronRight size={18}/>

                        </button>

                    </div>

                </div>

            </section>


            {/* Individual Event Details Modal */}

            {detail.open && (

                <div
                    className="fixed inset-0 z-50 bg-black/70
                               flex items-center justify-center
                               p-4"
                    onClick={closeDetails}
                >

                    <div
                        className="bg-slate-900 border border-slate-700
                                   rounded-xl w-full max-w-2xl
                                   max-h-[85vh] overflow-y-auto p-6"
                        onClick={e => e.stopPropagation()}
                    >

                        <div className="flex justify-between
                                        items-center mb-6">

                            <div>

                                <h3 className="text-xl font-bold text-white">
                                    Event Details
                                </h3>

                                <p className="text-xs text-slate-400 mt-1">
                                    Complete event record
                                </p>

                            </div>


                            <button
                                onClick={closeDetails}
                                className="text-slate-400 hover:text-white"
                                aria-label="Close event details"
                            >

                                <X size={22}/>

                            </button>

                        </div>


                        {detail.loading ? (

                            <p className="text-slate-300 py-8">
                                Loading event details...
                            </p>

                        ) : detail.error ? (

                            <p className="text-red-400">
                                {detail.error}
                            </p>

                        ) : detail.event ? (

                            <div className="space-y-5">

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                                    {[
                                        ["Event ID", detail.event._id],
                                        ["Event Type", detail.event.eventType],
                                        ["Service", detail.event.service],
                                        ["Environment", detail.event.environment],
                                        ["HTTP Method", detail.event.method],
                                        ["Endpoint", detail.event.endpoint],
                                        ["Status Code", detail.event.statusCode],
                                        ["Severity", detail.event.severity],
                                        ["Response Time", detail.event.responseTimeMs !== undefined
                                            ? `${detail.event.responseTimeMs} ms`
                                            : "N/A"],
                                        ["Timestamp", detail.event.timestamp
                                            ? new Date(detail.event.timestamp).toLocaleString()
                                            : "N/A"],
                                        ["Ingested At", detail.event.ingestedAt
                                            ? new Date(detail.event.ingestedAt).toLocaleString()
                                            : "N/A"],
                                        ["Message", detail.event.message || "No message"]
                                    ].map(([label, value]) => (

                                        <div
                                            key={label}
                                            className="bg-slate-800/70 rounded-lg p-3"
                                        >

                                            <p className="text-xs text-slate-400 mb-2">
                                                {label}
                                            </p>

                                            <p className="text-sm text-white
                                                          break-all">
                                                {value ?? "N/A"}
                                            </p>

                                        </div>

                                    ))}

                                </div>


                                <div>

                                    <h4 className="text-white font-semibold mb-3">
                                        Event Metadata
                                    </h4>

                                    <pre className="bg-slate-950
                                                    border border-slate-800
                                                    rounded-lg p-4
                                                    text-xs text-green-300
                                                    overflow-x-auto">
                                        {JSON.stringify(
                                            detail.event.metadata || {},
                                            null,
                                            2
                                        )}
                                    </pre>

                                </div>

                            </div>

                        ) : null}

                    </div>

                </div>

            )}

        </div>

    );

}

export default Events;
