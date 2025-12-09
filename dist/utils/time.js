import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import timezone from "dayjs/plugin/timezone.js";
dayjs.extend(utc);
dayjs.extend(timezone);
export const JST = "Asia/Tokyo";
export const parseJst = (value, format) => {
    if (!value || typeof value !== "string") {
        return dayjs(null);
    }
    return dayjs.tz(value, format, JST);
};
/**
 * 相対的な日時指定をパース（一回限り通知用）
 * 例: "明日 22:00" → 明日の22:00
 * 例: "明後日 10:00" → 明後日の10:00
 * 例: "来週月曜 10:00" → 来週月曜日の10:00
 * 例: "3日後 15:00" → 3日後の15:00
 */
export const parseRelativeTime = (input) => {
    const trimmed = input.trim();
    const now = dayjs.tz(JST);
    // パターン1: "明日 HH:mm" または "明日HH:mm"
    const tomorrowPattern = /明日\s*(\d{1,2}):(\d{2})/;
    const tomorrowMatch = trimmed.match(tomorrowPattern);
    if (tomorrowMatch) {
        const hour = parseInt(tomorrowMatch[1], 10);
        const minute = parseInt(tomorrowMatch[2], 10);
        if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
            return now.add(1, "day").hour(hour).minute(minute).second(0).millisecond(0);
        }
    }
    // パターン2: "明後日 HH:mm"
    const dayAfterTomorrowPattern = /明後日\s*(\d{1,2}):(\d{2})/;
    const dayAfterTomorrowMatch = trimmed.match(dayAfterTomorrowPattern);
    if (dayAfterTomorrowMatch) {
        const hour = parseInt(dayAfterTomorrowMatch[1], 10);
        const minute = parseInt(dayAfterTomorrowMatch[2], 10);
        if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
            return now.add(2, "day").hour(hour).minute(minute).second(0).millisecond(0);
        }
    }
    // パターン3: "来週[曜日] HH:mm"
    const nextWeekDayPattern = /来週\s*([日月火水木金土]曜?)\s*(\d{1,2}):(\d{2})/;
    const nextWeekDayMatch = trimmed.match(nextWeekDayPattern);
    if (nextWeekDayMatch) {
        const dayMap = {
            日: 0, 日曜: 0,
            月: 1, 月曜: 1,
            火: 2, 火曜: 2,
            水: 3, 水曜: 3,
            木: 4, 木曜: 4,
            金: 5, 金曜: 5,
            土: 6, 土曜: 6,
        };
        const targetDay = dayMap[nextWeekDayMatch[1]];
        if (targetDay !== undefined) {
            const hour = parseInt(nextWeekDayMatch[2], 10);
            const minute = parseInt(nextWeekDayMatch[3], 10);
            if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
                // 来週の指定された曜日を取得
                // まず1週間後を取得し、その週の指定された曜日に設定
                const nextWeek = now.add(1, "week");
                const targetDate = nextWeek.day(targetDay);
                return targetDate.hour(hour).minute(minute).second(0).millisecond(0);
            }
        }
    }
    // パターン4: "[数字]日後 HH:mm"
    const daysLaterPattern = /(\d+)日後\s*(\d{1,2}):(\d{2})/;
    const daysLaterMatch = trimmed.match(daysLaterPattern);
    if (daysLaterMatch) {
        const days = parseInt(daysLaterMatch[1], 10);
        const hour = parseInt(daysLaterMatch[2], 10);
        const minute = parseInt(daysLaterMatch[3], 10);
        if (days > 0 && days <= 365 && hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
            return now.add(days, "day").hour(hour).minute(minute).second(0).millisecond(0);
        }
    }
    return null;
};
/**
 * 柔軟な日付形式をパース
 * 例: "2025/1/10 22:00" → 2025-01-10 22:00形式に変換してパース
 * 例: "2025-1-10 22:00" → 2025-01-10 22:00形式に変換してパース
 */
export const parseFlexibleDate = (input) => {
    const trimmed = input.trim();
    // パターン1: "YYYY/M/D HH:mm" または "YYYY/M/DD HH:mm" など
    const slashPattern = /^(\d{4})\/(\d{1,2})\/(\d{1,2})\s+(\d{1,2}):(\d{2})$/;
    const slashMatch = trimmed.match(slashPattern);
    if (slashMatch) {
        const year = parseInt(slashMatch[1], 10);
        const month = parseInt(slashMatch[2], 10);
        const day = parseInt(slashMatch[3], 10);
        const hour = parseInt(slashMatch[4], 10);
        const minute = parseInt(slashMatch[5], 10);
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
            const normalized = `${year}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")} ${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
            return dayjs.tz(normalized, "YYYY-MM-DD HH:mm", JST);
        }
    }
    // パターン2: "YYYY-M-D HH:mm" など（既存の形式も受け付ける）
    const dashPattern = /^(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{2})$/;
    const dashMatch = trimmed.match(dashPattern);
    if (dashMatch) {
        const year = parseInt(dashMatch[1], 10);
        const month = parseInt(dashMatch[2], 10);
        const day = parseInt(dashMatch[3], 10);
        const hour = parseInt(dashMatch[4], 10);
        const minute = parseInt(dashMatch[5], 10);
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
            const normalized = `${year}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")} ${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
            return dayjs.tz(normalized, "YYYY-MM-DD HH:mm", JST);
        }
    }
    return null;
};
export const formatJst = (unixSeconds) => {
    if (!unixSeconds || typeof unixSeconds !== "number" || isNaN(unixSeconds)) {
        return "-";
    }
    const date = dayjs.unix(unixSeconds);
    if (!date.isValid()) {
        return "-";
    }
    return date.tz(JST).format("YYYY-MM-DD HH:mm");
};
/**
 * 簡易指定をcron文字列に変換
 * 例: "毎週金曜 21:00" → "0 21 * * FRI"
 * 例: "毎日 12:00" → "0 12 * * *"
 * 例: "毎週月曜 9:00" → "0 9 * * MON"
 */
export const parseSimpleSchedule = (input) => {
    const trimmed = input.trim();
    // 曜日マッピング
    const dayMap = {
        日: "SUN",
        月: "MON",
        火: "TUE",
        水: "WED",
        木: "THU",
        金: "FRI",
        土: "SAT",
        日曜: "SUN",
        月曜: "MON",
        火曜: "TUE",
        水曜: "WED",
        木曜: "THU",
        金曜: "FRI",
        土曜: "SAT",
    };
    // パターン1: "毎週[曜日] HH:mm" または "毎週[曜日]HH:mm"（複数曜日対応）
    // 例: "毎週火曜・水曜・木曜 10:21" または "毎週火曜,水曜,木曜 10:21"
    const weeklyMultiPattern = /毎週\s*((?:[日月火水木金土]曜?[・,、])+[日月火水木金土]曜?)\s*(\d{1,2}):(\d{2})/;
    const weeklyMultiMatch = trimmed.match(weeklyMultiPattern);
    if (weeklyMultiMatch && weeklyMultiMatch[1] && (weeklyMultiMatch[1].includes("・") || weeklyMultiMatch[1].includes(",") || weeklyMultiMatch[1].includes("、"))) {
        // 曜日部分を抽出（「火曜・水曜・木曜」のような形式）
        const dayPart = weeklyMultiMatch[1];
        const days = dayPart
            .split(/[・,、]/)
            .map((d) => d.trim())
            .filter((d) => d);
        const hour = parseInt(weeklyMultiMatch[2] || "0", 10);
        const minute = parseInt(weeklyMultiMatch[3] || "0", 10);
        if (days.length > 1 && hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
            const cronDays = days
                .map((d) => dayMap[d])
                .filter((d) => d)
                .join(",");
            if (cronDays && cronDays.split(",").length === days.length) {
                return `${minute} ${hour} * * ${cronDays}`;
            }
        }
    }
    // パターン1-1: "毎週[曜日] HH:mm" または "毎週[曜日]HH:mm"（単一曜日）
    const weeklyPattern = /毎週\s*([日月火水木金土]曜?)\s*(\d{1,2}):(\d{2})/;
    const weeklyMatch = trimmed.match(weeklyPattern);
    if (weeklyMatch) {
        const day = dayMap[weeklyMatch[1]];
        const hour = parseInt(weeklyMatch[2], 10);
        const minute = parseInt(weeklyMatch[3], 10);
        if (day && hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
            return `${minute} ${hour} * * ${day}`;
        }
    }
    // パターン2: "毎日 HH:mm"
    const dailyPattern = /毎日\s*(\d{1,2}):(\d{2})/;
    const dailyMatch = trimmed.match(dailyPattern);
    if (dailyMatch) {
        const hour = parseInt(dailyMatch[1], 10);
        const minute = parseInt(dailyMatch[2], 10);
        if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
            return `${minute} ${hour} * * *`;
        }
    }
    // パターン3: "毎週[曜日] HH時" または "毎週[曜日]HH時"
    const weeklyHourPattern = /毎週\s*([日月火水木金土]曜?)\s*(\d{1,2})時/;
    const weeklyHourMatch = trimmed.match(weeklyHourPattern);
    if (weeklyHourMatch) {
        const day = dayMap[weeklyHourMatch[1]];
        const hour = parseInt(weeklyHourMatch[2], 10);
        if (day && hour >= 0 && hour <= 23) {
            return `0 ${hour} * * ${day}`;
        }
    }
    // パターン4: "毎日 HH時"
    const dailyHourPattern = /毎日\s*(\d{1,2})時/;
    const dailyHourMatch = trimmed.match(dailyHourPattern);
    if (dailyHourMatch) {
        const hour = parseInt(dailyHourMatch[1], 10);
        if (hour >= 0 && hour <= 23) {
            return `0 ${hour} * * *`;
        }
    }
    return null;
};
export { dayjs };
