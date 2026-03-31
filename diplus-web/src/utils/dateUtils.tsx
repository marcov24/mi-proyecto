import { startOfWeek, endOfWeek, format, eachDayOfInterval, addDays, addHours } from "date-fns";

export const getCurrentWeekStartEndDates = () => {
  const currentDate = new Date();
  // Que la semana inicie en lunes
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });

  return {
    startDate: weekStart.getTime(),
    endDate: weekEnd.getTime(),
    startDateString: format(weekStart, 'yyyy-MM-dd'),
    endDateString: format(weekEnd, 'yyyy-MM-dd'),
  }
};

export const getCurrentWeekDates = () => {
  const currentDate = new Date();
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
  const currentWeekDates = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const weekDates = currentWeekDates.map(date => format(date, 'yyyy-MM-dd'));
  return weekDates;
};

export const getWeekDates = (startDate: Date) => {
  const weekStart = startOfWeek(startDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(startDate, { weekStartsOn: 1 });
  const currentWeekDates = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const weekDates = currentWeekDates.map(date => format(date, 'yyyy-MM-dd'));
  return weekDates;
};

export const getCurrentWeekDatesFormatted = () => {
  const currentDate = new Date();
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
  const currentWeekDates = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const weekDates = currentWeekDates.map(date => format(date, 'MMM dd'));
  return weekDates;
};

export const getHoursByTurns = () => {
  const generateHoursArray = (start: number, end: number) => {
    const hours = [];
    for (let i = start; i < end; i++) {
      const hour = i < 10 ? `0${i}:00` : `${i}:00`;
      hours.push(hour);
    }
    return hours;
  };

  const nightShift = [
    ...generateHoursArray(18, 24),
    ...generateHoursArray(0, 6),
  ];

  const dayShift = generateHoursArray(6, 18);
  return {
    nightShift,
    dayShift,
  };
};

export const getCurrentDay = () => {
  let currentShift = "dia";
  const currentDate = new Date();
  const isAfter7PM = currentDate.getHours() >= 19;
  // const isEnter00AM = 0 < currentDate.getHours() && currentDate.getHours() < 7;

  if (currentDate.getHours() < 19 && currentDate.getHours() >= 7) {
    currentShift = "dia";
  } else {
    currentShift = "noche";
  }

  return {
    shift: currentShift,
    startDate: isAfter7PM ? addDays(currentDate, 1) : currentDate,
    endDate: isAfter7PM ? addDays(currentDate, 1) : currentDate,
    startDateString: format(isAfter7PM ? addDays(currentDate, 1) : currentDate, "yyyy-MM-dd"),
    endDateString: format(isAfter7PM ? addDays(currentDate, 1) : currentDate, "yyyy-MM-dd"),
  };
}

export const planDayDateParser = (e: string) => {
  return format(addHours(new Date(e), 5), 'yyyy-MM-dd');
}

/**
 * Parses a date string from the server.
 * If the string ends with 'Z', it removes it to prevent the browser from interpreting it as UTC
 * and converting it to the local timezone (which would subtract hours).
 * This forces the browser to treat the date string as Local Time.
 */
export const parseServerDate = (dateStr: string | Date): Date => {
  if (dateStr instanceof Date) return dateStr;
  if (!dateStr) return new Date();

  // If it ends in Z, strip it so it's treated as "Local Time"
  if (typeof dateStr === 'string' && dateStr.endsWith('Z')) {
    return new Date(dateStr.slice(0, -1));
  }

  return new Date(dateStr);
};