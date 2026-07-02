import React from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';

interface DatePickerProps {
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (date: string) => void;
}

export const DatePicker: React.FC<DatePickerProps> = ({ selectedDate, onSelectDate }) => {
  // Generate a list of 7 days around the current week (starting Sunday)
  const getWeekDays = () => {
    const days = [];
    const baseDate = new Date(); // Actual Today
    const currentDayOfWeek = baseDate.getDay(); // 0-6 (Sun-Sat)
    
    // Start of the week (Sunday)
    const sunday = new Date(baseDate);
    sunday.setDate(baseDate.getDate() - currentDayOfWeek);

    for (let i = 0; i < 7; i++) {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      days.push(d);
    }
    return days;
  };

  const daysOfCurrentWeek = getWeekDays();

  const formatDateString = (date: Date): string => {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const getDayName = (date: Date): string => {
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  };

  const isToday = (date: Date): boolean => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const changeWeek = (direction: 'prev' | 'next') => {
    // Let's parse the currently selected date
    const current = new Date(selectedDate);
    const offset = direction === 'prev' ? -7 : 7;
    current.setDate(current.getDate() + offset);
    onSelectDate(formatDateString(current));
  };

  // Helper to get formatted display name of the month
  const selectedDateObject = new Date(selectedDate);
  const monthName = selectedDateObject.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-100 flex flex-col gap-4" id="date-picker-container">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-indigo-600" />
          <span className="font-semibold font-display text-slate-800 text-base">
            {monthName}
          </span>
          {isToday(selectedDateObject) && (
            <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100">
              Today
            </span>
          )}
        </div>

        {/* Navigation arrows */}
        <div className="flex items-center gap-1.5">
          <button
            id="prev-week-btn"
            onClick={() => changeWeek('prev')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800 transition-colors"
            title="Previous Week"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            id="today-btn"
            onClick={() => onSelectDate(formatDateString(new Date()))}
            className="text-xs font-semibold px-2.5 py-1.5 hover:bg-slate-100 text-indigo-600 rounded-lg transition-colors"
          >
            Go to Today
          </button>
          <button
            id="next-week-btn"
            onClick={() => changeWeek('next')}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800 transition-colors"
            title="Next Week"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Week day row */}
      <div className="grid grid-cols-7 gap-2">
        {daysOfCurrentWeek.map((day, idx) => {
          const dateStr = formatDateString(day);
          const isSel = selectedDate === dateStr;
          const isDayToday = isToday(day);

          return (
            <button
              id={`date-btn-${dateStr}`}
              key={idx}
              onClick={() => onSelectDate(dateStr)}
              className={`flex flex-col items-center justify-center p-2.5 rounded-xl transition-all duration-200 cursor-pointer ${
                isSel
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 font-semibold'
                  : 'hover:bg-slate-50 text-slate-600'
              }`}
            >
              <span className={`text-[10px] uppercase tracking-wider ${isSel ? 'text-indigo-100' : 'text-slate-400'}`}>
                {getDayName(day)}
              </span>
              <span className="text-base font-bold font-display mt-0.5">
                {day.getDate()}
              </span>
              {isDayToday && !isSel && (
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1" />
              )}
              {isDayToday && isSel && (
                <span className="w-1.5 h-1.5 rounded-full bg-white mt-1" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
