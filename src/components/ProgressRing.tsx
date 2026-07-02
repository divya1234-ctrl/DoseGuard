import React from 'react';
import { CheckCircle2, Award } from 'lucide-react';

interface ProgressRingProps {
  takenCount: number;
  totalCount: number;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({ takenCount, totalCount }) => {
  const percentage = totalCount > 0 ? Math.round((takenCount / totalCount) * 100) : 0;
  
  // SVG Calculations
  const radius = 50;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6" id="progress-ring-card">
      <div className="flex items-center gap-4">
        {/* Progress Ring Visual */}
        <div className="relative flex items-center justify-center w-28 h-28 shrink-0">
          <svg className="w-full h-full transform -rotate-90">
            {/* Background Track Circle */}
            <circle
              cx="56"
              cy="56"
              r={radius}
              className="text-slate-100"
              strokeWidth={strokeWidth}
              stroke="currentColor"
              fill="transparent"
            />
            {/* Foreground Progress Circle */}
            <circle
              cx="56"
              cy="56"
              r={radius}
              className="text-indigo-600 transition-all duration-700 ease-out"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              stroke="currentColor"
              fill="transparent"
            />
          </svg>
          
          {/* Inner Text overlay */}
          <div className="absolute flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-bold font-display text-slate-900 tracking-tight">
              {percentage}%
            </span>
            <span className="text-[10px] uppercase font-medium text-slate-400 tracking-wider">
              Taken
            </span>
          </div>
        </div>

        {/* Dynamic description & states */}
        <div>
          <h2 className="text-lg font-bold font-display text-slate-900">Today's Adherence Rate</h2>
          <p className="text-sm text-slate-500 mt-1">
            You've taken <span className="font-semibold text-indigo-600">{takenCount}</span> of{' '}
            <span className="font-semibold text-slate-700">{totalCount}</span> scheduled doses today.
          </p>
          
          <div className="mt-3 flex items-center gap-2">
            {percentage === 100 ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 animate-pulse">
                <Award className="w-3.5 h-3.5" />
                Perfect Adherence!
              </span>
            ) : percentage >= 50 ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500" />
                Over halfway done! Keep it up.
              </span>
            ) : totalCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-50 text-slate-600 border border-slate-100">
                Good start. Stay on track!
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-50 text-slate-600 border border-slate-100">
                No medications scheduled.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Mini Stat Cards */}
      <div className="grid grid-cols-2 gap-4 w-full md:w-auto border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-6 shrink-0">
        <div className="text-center md:text-left">
          <div className="text-2xl font-bold font-display text-slate-800">
            {takenCount}
          </div>
          <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">
            Completed
          </div>
        </div>
        <div className="text-center md:text-left">
          <div className="text-2xl font-bold font-display text-slate-800">
            {totalCount - takenCount}
          </div>
          <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">
            Remaining
          </div>
        </div>
      </div>
    </div>
  );
};
