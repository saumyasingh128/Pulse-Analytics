
import { Routes, Route } from "react-router-dom";

import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";

import Dashboard from "./pages/Dashboard";
import Services from "./pages/Services";
import Errors from "./pages/Errors";
import Events from "./pages/Events";
import Alerts from "./pages/Alerts";
import AlertHistory from "./pages/AlertHistory";
import RecurringIncidents from "./pages/RecurringIncidents";
import RecurringIncidentAnalytics from "./pages/RecurringIncidentAnalytics";
import IncidentCorrelations from "./pages/IncidentCorrelations";
import IncidentCorrelationAnalytics from "./pages/IncidentCorrelationAnalytics";

function App() {

    return (

        <div className="min-h-screen bg-slate-950 flex">

            <Sidebar />

            <div className="flex-1 min-w-0">

                <Header />

                <main className="min-h-[calc(100vh-80px)]">

                    <Routes>

                        <Route
                            path="/"
                            element={<Dashboard />}
                        />

                        <Route
                            path="/services"
                            element={<Services />}
                        />

                        <Route
                            path="/errors"
                            element={<Errors />}
                        />

                        <Route
                            path="/events"
                            element={<Events />}
                        />

                        <Route
                            path="/alerts"
                            element={<Alerts />}
                        />
                        <Route path="/alert-history" element={<AlertHistory />} />
                        <Route
                                path="/recurring-incidents"
                                element={<RecurringIncidents />}
                            />
                            <Route
                                path="/recurring-incident-analytics"
                                element={<RecurringIncidentAnalytics />}
                            />
                                                        <Route
                                path="/incident-correlations"
                                element={<IncidentCorrelations />}
                            />
                            <Route
                            path="/incident-correlation-analytics"
                            element={<IncidentCorrelationAnalytics />}
                        />

                    </Routes>

                </main>

            </div>

        </div>

    );

}

export default App;
