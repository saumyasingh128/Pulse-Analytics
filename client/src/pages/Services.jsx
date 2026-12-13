
import { useEffect, useState } from "react";

import {
    Server,
    Activity,
    AlertTriangle,
    Clock,
    RefreshCw,
    CheckCircle2,
    TrendingUp
} from "lucide-react";

import api from "../api/api";


function Services() {

    const [data, setData] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");


    // Fetch service analytics
    const fetchServices = async () => {

        try {

            setLoading(true);
            setError("");

            const response =
                await api.get("/analytics/services");

            setData(response.data.data);

        } catch (err) {

            console.error("Service Analytics Error:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load service analytics"
            );

        } finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        fetchServices();

    }, []);


    // Loading state
    if (loading) {

        return (

            <div className="flex min-h-[60vh]
                            items-center justify-center gap-3">

                <RefreshCw
                    className="animate-spin text-indigo-400"
                    size={25}
                />

                <p className="text-slate-300">
                    Loading service analytics...
                </p>

            </div>

        );

    }


    // Error state
    if (error) {

        return (

            <div className="p-8 flex flex-col
                            items-center gap-4">

                <AlertTriangle
                    size={35}
                    className="text-red-400"
                />

                <p className="text-red-400">{error}</p>

                <button
                    onClick={fetchServices}
                    className="bg-indigo-600 px-5 py-2
                               rounded-lg text-white"
                >
                    Try Again
                </button>

            </div>

        );

    }


    const overall = data?.overall || {};
    const services = data?.services || [];


    // Reusable metric card
    const MetricCard = ({ title, value, subtitle, icon: Icon }) => (

        <div className="bg-slate-900 border border-slate-800
                        rounded-xl p-5">

            <div className="flex justify-between items-center">

                <p className="text-sm text-slate-400">
                    {title}
                </p>

                <Icon size={21} className="text-indigo-400"/>

            </div>

            <h2 className="text-2xl font-bold text-white mt-4">
                {value}
            </h2>

            <p className="text-xs text-slate-500 mt-2">
                {subtitle}
            </p>

        </div>

    );


    return (

        <div className="p-5 md:p-8 space-y-8">


            {/* Page Header */}

            <div className="flex flex-col sm:flex-row
                            sm:items-center justify-between gap-4">

                <div>

                    <div className="flex items-center gap-2 mb-2">

                        <span className="w-2 h-2 rounded-full
                                         bg-green-400"/>

                        <span className="text-green-400 text-xs
                                         uppercase tracking-wider">
                            Service Monitoring
                        </span>

                    </div>

                    <h2 className="text-2xl md:text-3xl
                                   font-bold text-white">
                        Services Overview
                    </h2>

                    <p className="text-slate-400 text-sm mt-2">
                        Monitor and compare your application services.
                    </p>

                </div>


                <button
                    onClick={fetchServices}
                    className="flex items-center justify-center
                               gap-2 bg-indigo-600
                               hover:bg-indigo-500
                               px-4 py-2.5 rounded-lg
                               text-white"
                >

                    <RefreshCw size={16}/>

                    Refresh

                </button>

            </div>


            {/* Overview Cards */}

            <div className="grid grid-cols-1 sm:grid-cols-2
                            xl:grid-cols-4 gap-5">

                <MetricCard
                    title="Total Services"
                    value={data?.serviceCount ?? 0}
                    subtitle="Monitored application services"
                    icon={Server}
                />

                <MetricCard
                    title="Total Requests"
                    value={(overall.totalRequests || 0).toLocaleString()}
                    subtitle="Combined API requests"
                    icon={Activity}
                />

                <MetricCard
                    title="Slowest Service"
                    value={data?.slowestService?.service || "N/A"}
                    subtitle={`${data?.slowestService?.averageResponseTimeMs ?? 0} ms average latency`}
                    icon={Clock}
                />

                <MetricCard
                    title="Most Failed Service"
                    value={data?.mostFailedService?.service || "N/A"}
                    subtitle={`${data?.mostFailedService?.failedRequests ?? 0} failed requests`}
                    icon={AlertTriangle}
                />

            </div>


            {/* Overall Request Summary */}

            <div className="bg-slate-900 border
                            border-slate-800 rounded-xl p-6">

                <h3 className="text-lg font-semibold text-white">
                    Overall Service Statistics
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3
                                gap-6 mt-6">

                    <div>

                        <p className="text-slate-400 text-sm">
                            Successful Requests
                        </p>

                        <p className="text-2xl font-bold
                                      text-green-400 mt-2">
                            {overall.successfulRequests ?? 0}
                        </p>

                    </div>


                    <div>

                        <p className="text-slate-400 text-sm">
                            Failed Requests
                        </p>

                        <p className="text-2xl font-bold
                                      text-red-400 mt-2">
                            {overall.failedRequests ?? 0}
                        </p>

                    </div>


                    <div>

                        <p className="text-slate-400 text-sm">
                            Overall Error Rate
                        </p>

                        <p className="text-2xl font-bold
                                      text-amber-400 mt-2">
                            {overall.errorRate ?? 0}%
                        </p>

                    </div>

                </div>

            </div>


            {/* Service Performance Table */}

            <div className="bg-slate-900 border
                            border-slate-800 rounded-xl p-6
                            overflow-x-auto">

                <div className="mb-6">

                    <h3 className="text-lg font-semibold text-white">
                        Individual Service Performance
                    </h3>

                    <p className="text-sm text-slate-400 mt-1">
                        Detailed performance statistics for each service.
                    </p>

                </div>


                {services.length === 0 ? (

                    <p className="text-slate-400 py-8 text-center">
                        No service records available.
                    </p>

                ) : (

                    <table className="w-full min-w-[850px] text-left">

                        <thead>

                            <tr className="text-xs text-slate-400
                                           uppercase border-b
                                           border-slate-700">

                                <th className="py-4">Service Name</th>

                                <th>Requests</th>

                                <th>Successful</th>

                                <th>Failed</th>

                                <th>Error Rate</th>

                                <th>Avg Latency</th>

                                <th>P95 Latency</th>

                            </tr>

                        </thead>


                        <tbody>

                            {services.map((service) => (

                                <tr
                                    key={service.service}
                                    className="border-b border-slate-800
                                               hover:bg-slate-800/40
                                               transition-colors"
                                >

                                    <td className="py-5">

                                        <div className="flex items-center gap-3">

                                            <div className="bg-indigo-500/10
                                                            p-2 rounded-lg">

                                                <Server
                                                    size={17}
                                                    className="text-indigo-400"
                                                />

                                            </div>

                                            <span className="text-white
                                                             font-medium">
                                                {service.service}
                                            </span>

                                        </div>

                                    </td>


                                    <td className="text-slate-300">
                                        {service.totalRequests}
                                    </td>


                                    <td className="text-green-400">
                                        {service.successfulRequests}
                                    </td>


                                    <td className="text-red-400">
                                        {service.failedRequests}
                                    </td>


                                    <td>

                                        <span className={
                                            `px-3 py-1 rounded-full text-xs
                                            font-medium ${
                                                service.errorRate >= 10
                                                ? "bg-red-500/10 text-red-400"
                                                : service.errorRate >= 5
                                                ? "bg-amber-500/10 text-amber-400"
                                                : "bg-green-500/10 text-green-400"
                                            }`
                                        }>

                                            {service.errorRate}%

                                        </span>

                                    </td>


                                    <td className="text-slate-300">
                                        {service.averageResponseTimeMs} ms
                                    </td>


                                    <td className="text-slate-300">
                                        {service.p95ResponseTimeMs} ms
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                )}

            </div>


            {/* Service Performance Insight */}

            <div className="bg-indigo-500/10 border
                            border-indigo-500/20 rounded-xl p-6">

                <div className="flex items-center gap-3">

                    <TrendingUp
                        size={22}
                        className="text-indigo-400"
                    />

                    <h3 className="text-white font-semibold">
                        Performance Insight
                    </h3>

                </div>

                <p className="text-slate-300 text-sm mt-3">

                    {data?.slowestService
                        ? `${data.slowestService.service} currently has the highest average response time at ${data.slowestService.averageResponseTimeMs} ms.`
                        : "No performance information is available yet."
                    }

                </p>

            </div>


        </div>

    );

}

export default Services;
