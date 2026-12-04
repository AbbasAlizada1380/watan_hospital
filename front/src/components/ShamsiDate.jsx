import DatePicker, { DateObject } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import gregorian from "react-date-object/calendars/gregorian";
import gregorian_en from "react-date-object/locales/gregorian_en";
import { FaRegCalendar, FaXmark } from "react-icons/fa6";

/** Solar Hijri calendar with the month names used in Afghanistan. */
export const afghanLocale = {
  name: "persian_af",
  months: [
    ["حمل", "حمل"],
    ["ثور", "ثور"],
    ["جوزا", "جوزا"],
    ["سرطان", "سرطان"],
    ["اسد", "اسد"],
    ["سنبله", "سنبله"],
    ["میزان", "میزان"],
    ["عقرب", "عقرب"],
    ["قوس", "قوس"],
    ["جدی", "جدی"],
    ["دلو", "دلو"],
    ["حوت", "حوت"],
  ],
  weekDays: [
    ["شنبه", "ش"],
    ["یکشنبه", "ی"],
    ["دوشنبه", "د"],
    ["سه‌شنبه", "س"],
    ["چهارشنبه", "چ"],
    ["پنجشنبه", "پ"],
    ["جمعه", "ج"],
  ],
  digits: ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"],
  meridiems: [
    ["قبل از ظهر", "ق.ظ"],
    ["بعد از ظهر", "ب.ظ"],
  ],
};

/** "2026-12-05" → Date (noon, so time zones never shift the day). */
const toDate = (iso) => (iso ? new Date(`${String(iso).slice(0, 10)}T12:00:00`) : null);

/** Shamsi DateObject → "2026-12-05" (what the API stores). */
const toISO = (d) => (d ? new DateObject(d).convert(gregorian, gregorian_en).format("YYYY-MM-DD") : "");

/**
 * Shamsi date picker. Shows and picks dates in the Solar Hijri calendar,
 * but `value` / `onChange` use Gregorian "YYYY-MM-DD" strings for the API.
 */
export default function ShamsiDate({ value, onChange, required, placeholder = "انتخاب تاریخ", clearable = true, className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <DatePicker
        value={value ? toDate(value) : ""}
        onChange={(d) => onChange(toISO(d))}
        onOpenPickNewDate={false}
        calendar={persian}
        locale={afghanLocale}
        format="DD MMMM YYYY"
        calendarPosition="bottom-right"
        fixMainPosition
        editable={false}
        portal
        zIndex={60}
        weekStartDayIndex={0}
        mapDays={({ date }) => (date.weekDay.index === 6 ? { className: "rmdp-friday" } : {})}
        containerStyle={{ width: "100%" }}
        inputClass="input pl-14 cursor-pointer"
        placeholder={placeholder}
        required={required}
      >
        <div className="flex justify-center gap-2 border-t border-slate-100 p-2">
          <button type="button" className="rounded-md px-3 py-1 text-xs text-cyan-700 hover:bg-cyan-50" onClick={() => onChange(toISO(new DateObject({ calendar: persian })))}>
            امروز
          </button>
        </div>
      </DatePicker>
      <div className="pointer-events-none absolute inset-y-0 left-2 flex items-center gap-1 text-slate-400">
        {clearable && value && (
          <button type="button" className="pointer-events-auto p-1 hover:text-red-500" onClick={() => onChange("")} aria-label="پاک کردن تاریخ">
            <FaXmark />
          </button>
        )}
        <FaRegCalendar />
      </div>
    </div>
  );
}
