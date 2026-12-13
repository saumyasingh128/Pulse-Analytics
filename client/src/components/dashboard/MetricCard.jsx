import { Activity } from "lucide-react";

function MetricCard({ title, value, subtitle, icon: Icon }) {

    return (
        <div className="bg-slate-900 border border-slate-800
                        rounded-xl p-5 hover:border-indigo-500
                        transition-all">

            <div className="flex items-center justify-between">

                <p className="text-sm text-slate-400">
                    {title}
                </p>

                <Icon
                    size={21}
                    className="text-indigo-400"
                />

            </div>

            <h2 className="text-3xl font-bold text-white mt-4">
                {value}
            </h2>

            <p className="text-xs text-slate-500 mt-2">
                {subtitle}
            </p>

        </div>
    );
}

export default MetricCard;