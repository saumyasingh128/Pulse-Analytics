
import { useLocation } from "react-router-dom";

import {
    Bell,
    Search,
    Activity
} from "lucide-react";

import { useEffect, useState } from "react";

import socket from "../../socket/socket";


const pageDetails = {

    "/": {
        title: "Overview",
        description: "Monitor your application performance"
    },

    "/services": {
        title: "Service Monitoring",
        description: "Monitor and compare application services"
    },

    "/errors": {
        title: "Error Analytics",
        description: "Track and analyze application failures"
    },

    "/events": {
        title: "Event Explorer",
        description: "Explore and filter application events"
    }

};


function Header() {

    const location = useLocation();

    const currentPage =
        pageDetails[location.pathname] || pageDetails["/"];


    // Socket connection status
    const [connected, setConnected] = useState(socket.connected);

    const [connecting, setConnecting] = useState(!socket.connected);


    // Listen for Socket.IO connection events
    useEffect(() => {

        const handleConnect = () => {
            setConnected(true);
            setConnecting(false);
        };


        const handleDisconnect = () => {
            setConnected(false);
            setConnecting(true);
        };


        const handleConnectionError = () => {
            setConnected(false);
            setConnecting(true);
        };


        // Register listeners
        socket.on("connect", handleConnect);

        socket.on("disconnect", handleDisconnect);

        socket.on("connect_error", handleConnectionError);


        // Check current connection state
        setConnected(socket.connected);

        setConnecting(!socket.connected);


        // Cleanup listeners
        return () => {

            socket.off("connect", handleConnect);

            socket.off("disconnect", handleDisconnect);

            socket.off("connect_error", handleConnectionError);

        };

    }, []);


    // Determine connection status
    const connectionStatus = connected
        ? "Live Connected"
        : connecting
            ? "Connecting..."
            : "Disconnected";


    const statusColor = connected
        ? "bg-green-400"
        : connecting
            ? "bg-amber-400"
            : "bg-red-400";


    const textColor = connected
        ? "text-green-400"
        : connecting
            ? "text-amber-400"
            : "text-red-400";


    return (

        <header className="h-20 border-b border-slate-800
                           flex items-center justify-between
                           px-5 md:px-8 bg-slate-950">


            {/* Page Information */}

            <div>

                <h2 className="text-xl font-semibold text-white">

                    {currentPage.title}

                </h2>


                <p className="text-xs text-slate-400 mt-1">

                    {currentPage.description}

                </p>

            </div>


            {/* Header Actions */}

            <div className="flex items-center gap-4 md:gap-5">


                {/* Search */}

                <button
                    type="button"
                    aria-label="Search"
                    title="Search"
                    className="text-slate-400 hover:text-white
                               transition-colors"
                >

                    <Search size={20}/>

                </button>


                {/* Notifications */}

                <button
                    type="button"
                    aria-label="Notifications"
                    title="Notifications"
                    className="text-slate-400 hover:text-white
                               transition-colors"
                >

                    <Bell size={20}/>

                </button>


                {/* Live Connection Status */}

                <div
                    className="flex items-center gap-2
                               bg-slate-900 border border-slate-800
                               px-3 py-2 rounded-lg"
                    title="Socket.IO connection status"
                    role="status"
                    aria-live="polite"
                >

                    <span
                        className={`w-2 h-2 rounded-full
                                    ${statusColor}
                                    ${connected ? "animate-pulse" : ""}`}
                    />


                    <Activity
                        size={16}
                        className={textColor}
                    />


                    <span className={`text-xs font-medium
                                      ${textColor}`}>

                        {connectionStatus}

                    </span>

                </div>

            </div>

        </header>

    );

}


export default Header;
