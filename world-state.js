const NONE_VALUES = new Set(['', '(none)', 'none', 'null', 'n/a']);
const UNCHANGED_VALUES = new Set(['unchanged', '(unchanged)', 'same', 'no change']);

export const WORLD_TIME_SLOTS = Object.freeze(['morning', 'afternoon', 'evening', 'night']);
export const WORLD_WEATHER_CONDITIONS = Object.freeze([
    'clear',
    'partly_cloudy',
    'cloudy',
    'overcast',
    'light_rain',
    'heavy_rain',
    'storm',
]);

export const DEFAULT_WORLD_STATE = Object.freeze({
    reputationLocation: '',
    place: '',
    area: '',
    indoors: false,
    positionEstablished: false,
    dayIndex: 1,
    timeOfDay: 'afternoon',
    timeEstablished: false,
    // Minutes into the current slot. The visible clock is still four slots - morning,
    // afternoon, evening, night - and nobody ever reads this. It exists because a turn of
    // combat advances about thirty seconds, and four slots cannot express thirty seconds;
    // without a smaller unit those minutes are thrown away and a long fight leaves the
    // clock exactly where it started.
    clockMinutes: 0,
    weather: Object.freeze({
        condition: 'clear',
        remainingSlots: 2,
        remainingMinutes: 720,
    }),
    weatherEstablished: false,
});

export function normalizeWorldState(value = {}) {
    const source = value && typeof value === 'object' ? value : {};
    const weather = source.weather && typeof source.weather === 'object' ? source.weather : {};
    const reputationLocation = cleanWorldText(source.reputationLocation, 120);
    const place = cleanWorldText(source.place, 120);
    const area = cleanWorldText(source.area, 120);
    const indoors = normalizeWorldBool(source.indoors, DEFAULT_WORLD_STATE.indoors);
    const dayIndex = clampInt(source.dayIndex, 1, 9999, DEFAULT_WORLD_STATE.dayIndex);
    const timeOfDay = normalizeTimeOfDay(source.timeOfDay) || DEFAULT_WORLD_STATE.timeOfDay;
    const weatherCondition = normalizeWeatherCondition(weather.condition ?? source.weatherCondition) || DEFAULT_WORLD_STATE.weather.condition;
    const weatherRemainingSlots = clampInt(weather.remainingSlots ?? source.weatherRemainingSlots, 0, 8, DEFAULT_WORLD_STATE.weather.remainingSlots);
    const weatherRemainingMinutes = Math.max(1, Number(weather.remainingMinutes ?? source.weatherRemainingMinutes) || (weatherRemainingSlots * WORLD_SLOT_MINUTES));
    const weatherPrevious = normalizeWeatherCondition(weather.previousCondition ?? source.weatherPreviousCondition) || null;
    return {
        reputationLocation,
        place,
        area,
        indoors,
        positionEstablished: normalizeEstablishedFlag(
            source.positionEstablished ?? source.established?.position,
            inferLegacyPositionEstablished(source, indoors),
        ),
        dayIndex,
        timeOfDay,
        clockMinutes: (() => {
            const raw = Number(source.clockMinutes);
            if (!Number.isFinite(raw) || raw <= 0) return DEFAULT_WORLD_STATE.clockMinutes;
            return Math.min(raw, WORLD_SLOT_MINUTES - 0.001);
        })(),
        timeEstablished: normalizeEstablishedFlag(
            source.timeEstablished ?? source.established?.time,
            dayIndex !== DEFAULT_WORLD_STATE.dayIndex || timeOfDay !== DEFAULT_WORLD_STATE.timeOfDay,
        ),
        weather: {
            condition: weatherCondition,
            remainingSlots: weatherRemainingSlots,
            remainingMinutes: weatherRemainingMinutes,
            previousCondition: weatherPrevious,
        },
        weatherEstablished: normalizeEstablishedFlag(
            source.weatherEstablished ?? source.established?.weather,
            weatherCondition !== DEFAULT_WORLD_STATE.weather.condition
                || weatherRemainingSlots !== DEFAULT_WORLD_STATE.weather.remainingSlots,
        ),
    };
}

export function normalizeWorldStateDelta(value = {}) {
    const source = value && typeof value === 'object' ? value : {};
    return {
        reputationLocation: cleanWorldDeltaText(source.reputationLocation, 120),
        place: cleanWorldDeltaText(source.place, 120),
        area: cleanWorldDeltaText(source.area, 120),
        indoors: normalizeWorldDeltaBool(source.indoors),
        timeAdvance: normalizeTimeAdvance(source.timeAdvance),
        timeAdvanceCount: clampInt(source.timeAdvanceCount, 1, 3650, 1),
        timeAdvanceMinutes: clampInt(source.timeAdvanceMinutes, 0, 10080, 0),
        timeOfDay: normalizeTimeOfDay(source.timeOfDay ?? source.explicitTimeOfDay),
        weatherCondition: normalizeWeatherCondition(source.weatherCondition) || null,
        weatherTick: normalizeWeatherTick(source.weatherTick),
    };
}

export function normalizeWorldTransition(value = {}) {
    const source = value && typeof value === 'object' ? value : {};
    return {
        ...normalizeWorldStateDelta({
            reputationLocation: source.reputationLocation,
            place: source.place,
            area: source.area,
            indoors: source.indoors,
            timeAdvance: source.timeAdvance,
            timeAdvanceCount: source.timeAdvanceCount,
            timeAdvanceMinutes: source.timeAdvanceMinutes,
            timeOfDay: source.timeOfDay,
            weatherCondition: 'unchanged',
            weatherTick: 'auto',
        }),
        requiresSuccess: normalizeWorldBool(source.requiresSuccess, false),
        evidence: cleanWorldText(source.evidence, 280),
    };
}

export function projectWorldStateTransition(before = {}, transition = {}, options = {}) {
    const normalized = normalizeWorldTransition(transition);
    if (normalized.requiresSuccess
        && options.assumeSuccess !== true
        && !worldTransitionResolutionSucceeded(options.resolutionPacket)) {
        return normalizeWorldState(before);
    }
    return applyWorldStateDelta(before, normalized, {
        adventureIntro: options.adventureIntro === true,
        seed: options.seed || '',
    });
}

export function removeAlreadyProjectedWorldStateDelta(delta, beforeValue = {}, projectedValue = {}) {
    const next = normalizeWorldStateDelta(delta || {});
    const before = normalizeWorldState(beforeValue || {});
    const projected = normalizeWorldState(projectedValue || {});
    let removedProjectedChange = false;

    for (const field of ['reputationLocation', 'place', 'area', 'indoors']) {
        if (next[field] === null) continue;
        if (before[field] !== projected[field] && next[field] === projected[field]) {
            next[field] = null;
            removedProjectedChange = true;
        }
    }

    // Minutes count as a clock change: a two-hour interval can leave the day and the slot identical
    // and still have moved time, and a tracker delta reporting the same two hours must not add them.
    const projectedClockChanged = before.dayIndex !== projected.dayIndex
        || before.timeOfDay !== projected.timeOfDay
        || Math.round(before.clockMinutes) !== Math.round(projected.clockMinutes);
    if (projectedClockChanged && (next.timeAdvance !== 'none' || next.timeOfDay)) {
        const candidate = applyWorldStateDelta(before, {
            reputationLocation: null,
            place: null,
            area: null,
            indoors: null,
            timeAdvance: next.timeAdvance,
            timeAdvanceCount: next.timeAdvanceCount,
            timeAdvanceMinutes: next.timeAdvanceMinutes,
            timeOfDay: next.timeOfDay,
            weatherCondition: null,
            weatherTick: 'none',
        });
        if (candidate.dayIndex === projected.dayIndex
            && candidate.timeOfDay === projected.timeOfDay
            && Math.round(candidate.clockMinutes) === Math.round(projected.clockMinutes)) {
            next.timeAdvance = 'none';
            next.timeAdvanceCount = 1;
            next.timeAdvanceMinutes = 0;
            next.timeOfDay = '';
            removedProjectedChange = true;
        }
    }

    const hasRemainingTransition = ['reputationLocation', 'place', 'area', 'indoors']
        .some(field => next[field] !== null)
        || next.timeAdvance !== 'none'
        || Boolean(next.timeOfDay);
    if (removedProjectedChange && !hasRemainingTransition) {
        next.weatherTick = 'none';
    }

    return next;
}

export function applyWorldStateDelta(before = {}, delta = {}, options = {}) {
    const base = normalizeWorldState(before);
    const patch = normalizeWorldStateDelta(delta);
    const next = normalizeWorldState(base);

    const changedPlace = patch.place !== null && patch.place !== next.place;
    const changedReputationLocation = patch.reputationLocation !== null && patch.reputationLocation !== next.reputationLocation;

    if (patch.reputationLocation !== null) next.reputationLocation = patch.reputationLocation;
    if (patch.place !== null) next.place = patch.place;
    if (patch.area !== null) next.area = patch.area;
    if (patch.indoors !== null) {
        next.indoors = patch.indoors;
        next.positionEstablished = true;
    }

    const beforeClockIndex = worldTimeIndex(next);
    const beforeClockMinutes = clampInt(next.clockMinutes, 0, WORLD_SLOT_MINUTES - 1, 0);
    const beforeTimeOfDay = next.timeOfDay;
    applyTimeAdvance(next, patch);
    const timeChanged = beforeTimeOfDay !== next.timeOfDay || patch.timeAdvance !== 'none';
    if (patch.timeOfDay || patch.timeAdvance === 'overnight' || (next.timeEstablished && timeChanged)) {
        next.timeEstablished = true;
    }

    if (options.allowExplicitWeather === true && patch.weatherCondition) {
        next.weather = {
            condition: patch.weatherCondition,
            remainingSlots: clampInt(options.weatherRemainingSlots, 1, 8, DEFAULT_WORLD_STATE.weather.remainingSlots),
            remainingMinutes: Math.max(1, clampInt(options.weatherRemainingSlots, 1, 8, 2) * WORLD_SLOT_MINUTES),
        };
        next.weatherEstablished = true;
    }

    const shouldTickWeather = options.adventureIntro !== true
        && next.weatherEstablished
        && (patch.weatherTick === 'tick'
            || (patch.weatherTick === 'auto' && (timeChanged || changedPlace || changedReputationLocation)));
    if (shouldTickWeather) {
        // Weather is charged in minutes of fiction, not in whole slots, so a two-hour turn can end
        // a shower that a four-hour slot would have kept raining.
        const elapsedMinutes = Math.max(
            1,
            Math.round((worldTimeIndex(next) - beforeClockIndex) * WORLD_SLOT_MINUTES
                + (next.clockMinutes - beforeClockMinutes)),
        );
        if (next.weather.remainingMinutes === undefined) {
            next.weather = {
                ...next.weather,
                remainingMinutes: Math.max(1, clampInt(next.weather.remainingSlots, 1, 8, 1) * WORLD_SLOT_MINUTES),
            };
        }
        for (let index = 0; index < elapsedMinutes; index += 1) {
            const seedParts = [
                options.seed || '',
                next.dayIndex,
                next.timeOfDay,
                next.reputationLocation,
                next.place,
                next.weather.condition,
                next.weather.remainingMinutes,
            ];
            if (index > 0) seedParts.push(index);
            next.weather = advanceWeatherState(next.weather, {
                seed: seedParts.join('|'),
            });
        }
        next.weather.established = true;
        next.weatherEstablished = true;
    }

    return normalizeWorldState(next);
}

export function worldStateHasMeaningfulValue(value = {}) {
    const state = normalizeWorldState(value);
    return Boolean(
        state.reputationLocation
        || state.place
        || state.area
        || state.positionEstablished
        || state.timeEstablished
        || state.weatherEstablished
    );
}

export function formatWorldStateForDisplay(value = {}) {
    const state = normalizeWorldState(value);
    return {
        reputationLocation: state.reputationLocation || 'Unknown',
        place: state.place || 'Unknown',
        area: state.area || 'Unknown',
        indoors: state.positionEstablished ? (state.indoors ? 'Indoors' : 'Outdoors') : 'Unknown',
        day: state.timeEstablished ? `Day ${state.dayIndex}` : 'Unknown',
        timeOfDay: state.timeEstablished ? titleCase(state.timeOfDay) : 'Unknown',
        weather: state.weatherEstablished ? titleCase(state.weather.condition.replace(/_/g, ' ')) : 'Unknown',
    };
}

export function summarizeWorldStateForNarration(value = {}) {
    const state = normalizeWorldState(value);
    const parts = [
        state.reputationLocation ? `reputationLocation=${state.reputationLocation}` : '',
        state.place ? `place=${state.place}` : '',
        state.area ? `area=${state.area}` : '',
        state.positionEstablished ? `position=${state.indoors ? 'indoors' : 'outdoors'}` : '',
        state.timeEstablished ? `day=${state.dayIndex}` : '',
        state.timeEstablished ? `timeOfDay=${state.timeOfDay}` : '',
        state.weatherEstablished ? `weather=${state.weather.condition}` : '',
    ].filter(Boolean);
    return parts.join('; ');
}

export function cleanWorldText(value, maxLength = 120) {
    const text = String(value ?? '')
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/^["']|["']$/g, '')
        .trim();
    if (NONE_VALUES.has(text.toLowerCase())) return '';
    if (UNCHANGED_VALUES.has(text.toLowerCase())) return '';
    return text.slice(0, maxLength);
}

function cleanWorldDeltaText(value, maxLength = 120) {
    const text = String(value ?? '')
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/^["']|["']$/g, '')
        .trim();
    const lower = text.toLowerCase();
    if (!text || UNCHANGED_VALUES.has(lower)) return null;
    if (NONE_VALUES.has(lower) || lower === 'unknown') return '';
    return text.slice(0, maxLength);
}

function normalizeWorldBool(value, fallback = false) {
    if (typeof value === 'boolean') return value;
    const text = String(value ?? '').trim().toLowerCase();
    if (['y', 'yes', 'true', '1', 'indoors', 'indoor', 'inside'].includes(text)) return true;
    if (['n', 'no', 'false', '0', 'outdoors', 'outdoor', 'outside'].includes(text)) return false;
    return Boolean(fallback);
}

function worldTransitionResolutionSucceeded(resolutionPacket = {}) {
    const rollNeeded = String(resolutionPacket?.RollNeeded ?? resolutionPacket?.rollNeeded ?? '').trim().toUpperCase();
    if (rollNeeded === 'N') return true;
    const outcome = String(resolutionPacket?.Outcome ?? resolutionPacket?.outcome ?? '').trim().toLowerCase();
    if (!outcome || outcome === 'no_roll') return true;
    const tier = String(resolutionPacket?.OutcomeTier ?? resolutionPacket?.outcomeTier ?? '').trim().toLowerCase();
    return outcome === 'success' || tier.includes('success');
}

function normalizeWorldDeltaBool(value) {
    const text = String(value ?? '').trim().toLowerCase();
    if (!text || UNCHANGED_VALUES.has(text)) return null;
    if (['y', 'yes', 'true', '1', 'indoors', 'indoor', 'inside'].includes(text)) return true;
    if (['n', 'no', 'false', '0', 'outdoors', 'outdoor', 'outside'].includes(text)) return false;
    return null;
}

function normalizeEstablishedFlag(value, fallback = false) {
    if (typeof value === 'boolean') return value;
    const text = String(value ?? '').trim().toLowerCase();
    if (['y', 'yes', 'true', '1'].includes(text)) return true;
    if (['n', 'no', 'false', '0'].includes(text)) return false;
    return Boolean(fallback);
}

function inferLegacyPositionEstablished(source) {
    if (!Object.prototype.hasOwnProperty.call(source || {}, 'indoors')) return false;
    if (typeof source.indoors === 'boolean') return true;
    const text = String(source?.indoors ?? '').trim().toLowerCase();
    return [
        'y', 'yes', 'true', '1', 'indoors', 'indoor', 'inside',
        'n', 'no', 'false', '0', 'outdoors', 'outdoor', 'outside',
    ].includes(text);
}

function normalizeTimeOfDay(value) {
    const text = String(value ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (!text || UNCHANGED_VALUES.has(text)) return '';
    if (WORLD_TIME_SLOTS.includes(text)) return text;
    if (['dawn', 'sunrise', 'early_morning'].includes(text)) return 'morning';
    if (['midday', 'noon', 'day', 'daytime'].includes(text)) return 'afternoon';
    if (['dusk', 'sunset', 'late_day'].includes(text)) return 'evening';
    if (['midnight', 'late_night', 'overnight'].includes(text)) return 'night';
    return '';
}

function normalizeTimeAdvance(value) {
    const text = String(value ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (!text || NONE_VALUES.has(text) || UNCHANGED_VALUES.has(text)) return 'none';
    if (['slot', 'time_slot', 'next_slot', 'later', 'later_that_day'].includes(text)) return 'slot';
    if (['overnight', 'sleep', 'rest_overnight', 'next_morning'].includes(text)) return 'overnight';
    if (['day', 'full_day', 'days', 'long_rest', 'time_skip'].includes(text)) return 'day';
    if (['explicit', 'set'].includes(text)) return 'explicit';
    return 'none';
}

function normalizeWeatherCondition(value) {
    const text = String(value ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (!text || NONE_VALUES.has(text) || UNCHANGED_VALUES.has(text)) return '';
    if (WORLD_WEATHER_CONDITIONS.includes(text)) return text;
    if (['sunny', 'fair', 'bright'].includes(text)) return 'clear';
    if (['partly_cloudy', 'partly', 'mixed_clouds'].includes(text)) return 'partly_cloudy';
    if (['gray', 'grey'].includes(text)) return 'cloudy';
    if (['drizzle', 'misty_rain', 'showers', 'rain'].includes(text)) return 'light_rain';
    if (['downpour', 'rainstorm'].includes(text)) return 'heavy_rain';
    if (['thunderstorm', 'violent_storm'].includes(text)) return 'storm';
    return '';
}

function normalizeWeatherTick(value) {
    const text = String(value ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (!text || text === 'auto') return 'auto';
    if (['n', 'no', 'none', 'false', '0', 'unchanged'].includes(text)) return 'none';
    if (['y', 'yes', 'tick', 'true', '1', 'advance'].includes(text)) return 'tick';
    return 'auto';
}

function applyTimeAdvance(next, patch) {
    const count = clampInt(patch.timeAdvanceCount, 1, 3650, 1);
    switch (patch.timeAdvance) {
        case 'slot':
            advanceTimeSlots(next, count);
            break;
        case 'overnight':
            next.dayIndex = clampInt(next.dayIndex + count, 1, 9999, next.dayIndex);
            next.timeOfDay = 'morning';
            // A jump lands on a slot boundary, so whatever fraction of the previous slot had
            // accumulated is spent. Without this the counter carries stale minutes into the
            // new slot and the next advancement fires early.
            next.clockMinutes = 0;
            break;
        case 'day':
            next.dayIndex = clampInt(next.dayIndex + count, 1, 9999, next.dayIndex);
            next.timeOfDay = patch.timeOfDay || 'morning';
            next.clockMinutes = 0;
            return;
        case 'explicit': {
            // The interval path: minutes, so "two hours" lands two hours away instead of one slot.
            const advanced = advanceWorldClock(next, patch.timeAdvanceMinutes || WORLD_SLOT_MINUTES);
            next.dayIndex = advanced.dayIndex;
            next.timeOfDay = advanced.timeOfDay;
            next.clockMinutes = advanced.clockMinutes;
            break;
        }
        case 'none':
        default:
            break;
    }
    if (patch.timeOfDay) {
        next.timeOfDay = patch.timeOfDay;
        next.clockMinutes = 0;
    }
}

// How long a slot lasts in fiction. Four hours makes a day feel like a day.
export const WORLD_SLOT_MINUTES = 360;

// How much fiction time a turn costs.
//
// Normal scenes run on real time, clamped: leaving for a night must not skip eight hours of
// conversation. Action scenes run at a flat thirty seconds a turn, because a fight is twenty
// minutes of fiction spread over forty turns of play, and real time would turn it into hours.
//
// The rule is read off the resolution packet, which the turn already computed. Nothing here
// asks the model what time it thinks it is.
// One real minute is ten minutes of fiction. The rate is the only lever for pacing, so it lives
// in one place: six real minutes make an hour, and a two and a half hour session is a game day.
export const REAL_MINUTES_TO_FICTION = 10;

// Longer than this between turns means the player walked away, and fiction should not have moved
// while nobody was playing. Six minutes is roughly the time it takes to read a reply and think.
export const IDLE_GAP_MINUTES = 6;

export function turnElapsedMinutes(options = {}) {
    const gap = Number(options.gapMinutes);
    const real = Number.isFinite(gap) && gap > 0 ? gap : 0;
    // Stated span wins: the prose already moved the clock, so reality must not add to it.
    if (options.statedSpan === true) return 0;
    // Action and combat are continuous scenes; they do not cost fiction time per real minute.
    if (options.rollNeeded === true) return 0;
    // An idle gap freezes the clock rather than charging for the absence.
    if (real > IDLE_GAP_MINUTES) return 0;
    return real * REAL_MINUTES_TO_FICTION;
}

// Adds fiction time to the clock and rolls the visible slot when the minutes fill it.
// Mutates a copy and returns it, the same shape as the other delta appliers.
export function advanceWorldClock(value = {}, minutes = 0) {
    const state = normalizeWorldState(value);
    const add = Number(minutes);
    if (!Number.isFinite(add) || add <= 0) return state;

    // clockMinutes stays fractional: an action turn is half a minute, and rounding each one
    // up would make forty turns of combat cost forty minutes instead of twenty.
    const total = Math.max(0, Number(state.clockMinutes) || 0) + add;
    const wholeSlots = Math.floor(total / WORLD_SLOT_MINUTES);
    const remainder = total - wholeSlots * WORLD_SLOT_MINUTES;

    if (wholeSlots > 0) {
        advanceTimeSlots(state, wholeSlots);
        state.timeEstablished = true;
    }
    state.clockMinutes = Math.min(remainder, WORLD_SLOT_MINUTES - 0.001);
    return state;
}

function advanceTimeSlots(state, count = 1) {
    const index = WORLD_TIME_SLOTS.indexOf(state.timeOfDay);
    const current = index >= 0 ? index : WORLD_TIME_SLOTS.indexOf(DEFAULT_WORLD_STATE.timeOfDay);
    const elapsed = clampInt(count, 1, 3650, 1);
    const absolute = current + elapsed;
    const elapsedDays = Math.floor(absolute / WORLD_TIME_SLOTS.length);
    const nextIndex = absolute % WORLD_TIME_SLOTS.length;
    state.dayIndex = clampInt(state.dayIndex + elapsedDays, 1, 9999, state.dayIndex);
    state.timeOfDay = WORLD_TIME_SLOTS[nextIndex];
    state.clockMinutes = 0;
}

function worldTimeIndex(state = {}) {
    const dayIndex = clampInt(state.dayIndex, 1, 9999, DEFAULT_WORLD_STATE.dayIndex);
    const slotIndex = WORLD_TIME_SLOTS.indexOf(normalizeTimeOfDay(state.timeOfDay));
    const slot = slotIndex >= 0 ? slotIndex : WORLD_TIME_SLOTS.indexOf(DEFAULT_WORLD_STATE.timeOfDay);
    return (dayIndex - 1) * WORLD_TIME_SLOTS.length + slot;
}

function advanceWeatherState(weather = {}, options = {}) {
    const current = normalizeWeatherCondition(weather.condition) || DEFAULT_WORLD_STATE.weather.condition;
    const remaining = Math.max(0, Number(weather.remainingMinutes ?? 0));
    if (remaining > 1) {
        const left = remaining - 1;
        return { condition: current, remainingMinutes: left, remainingSlots: Math.max(1, Math.ceil(left / WORLD_SLOT_MINUTES)) };
    }

    const roll = stableRoll(options.seed || current);
    const currentIndex = WORLD_WEATHER_CONDITIONS.indexOf(current);
    const index = currentIndex >= 0 ? currentIndex : 0;
    const nextIndex = chooseNextWeatherIndex(index, roll);
    const condition = WORLD_WEATHER_CONDITIONS[nextIndex] || DEFAULT_WORLD_STATE.weather.condition;
    const hold = weatherDurationMinutes(condition, roll);
    return {
        condition,
        previousCondition: current,
        remainingMinutes: hold,
        remainingSlots: Math.max(1, Math.ceil(hold / WORLD_SLOT_MINUTES)),
    };
}

function chooseNextWeatherIndex(index, roll) {
    const wetOrWorse = index >= WORLD_WEATHER_CONDITIONS.indexOf('light_rain');
    let step = 0;
    if (wetOrWorse) {
        if (roll <= 45) step = 0;
        else if (roll <= 70) step = -1;
        else if (roll <= 84) step = 1;
        else if (roll <= 95) step = -2;
        else step = 2;
    } else {
        if (roll <= 58) step = 0;
        else if (roll <= 78) step = 1;
        else if (roll <= 91) step = -1;
        else if (roll <= 97) step = 2;
        else step = -2;
    }
    return clampInt(index + step, 0, WORLD_WEATHER_CONDITIONS.length - 1, index);
}

// How long a condition holds, in minutes. Ranges rather than slot counts so a shower can pass in
// twenty minutes and a clear morning can last most of a day, and the roll inside the range is
// seeded per change so it is stable on a swipe but unpredictable to the reader.
const WEATHER_HOLD_MINUTES = Object.freeze({
    storm: [15, 90],
    heavy_rain: [30, 150],
    light_rain: [60, 240],
    overcast: [120, 360],
    cloudy: [120, 360],
    partly_cloudy: [180, 480],
    clear: [240, 720],
});

function weatherDurationMinutes(condition, roll) {
    const [min, max] = WEATHER_HOLD_MINUTES[condition] || WEATHER_HOLD_MINUTES.clear;
    const span = Math.max(0, max - min);
    return min + (Math.abs(roll) % (span + 1));
}

function weatherDurationSlots(condition, roll) {
    return Math.max(1, Math.round(weatherDurationMinutes(condition, roll) / WORLD_SLOT_MINUTES));
}

function stableRoll(seed) {
    const text = String(seed || 'world-weather');
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
        hash ^= text.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return (Math.abs(hash >>> 0) % 100) + 1;
}

function titleCase(value) {
    return String(value ?? '')
        .split(/\s+/)
        .filter(Boolean)
        .map(part => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

// A brand-new chat has no weather and no time: the tracker starts with both "unestablished",
// and the only thing that ever set them was the adventure intro. Every chat that began with a
// greeting therefore showed "Unknown" forever, and because the weather walk keys on the clock,
// the sky never moved.
//
// So the first turn seeds both. The draw is keyed on the chat id rather than the clock: a new
// chat gets a different opening every time, and the same chat always gets the same one, which
// keeps a swipe of the first message from changing the weather under the player.
export function seedInitialWorldState(value = {}, chatId = '') {
    const state = normalizeWorldState(value);
    if (state.timeEstablished && state.weatherEstablished) return state;

    const seedText = String(chatId || '').trim() || 'story-engine-world';
    const next = { ...state, weather: { ...state.weather } };

    if (!next.timeEstablished) {
        const timeRoll = stableRoll(`${seedText}|time`);
        next.timeOfDay = WORLD_TIME_SLOTS[timeRoll % WORLD_TIME_SLOTS.length];
        next.timeEstablished = true;
    }

    if (!next.weatherEstablished) {
        const weatherRoll = stableRoll(`${seedText}|weather`);
        const condition = seedWeatherCondition(weatherRoll);
        next.weather = {
            condition,
            remainingSlots: weatherDurationSlots(condition, weatherRoll),
            remainingMinutes: weatherDurationMinutes(condition, weatherRoll),
        };
        next.weatherEstablished = true;
    }

    return next;
}

// Weighted the way real weather is: clear and cloudy common, storms rare. A uniform draw over
// seven conditions would open one chat in seven in a storm.
function seedWeatherCondition(roll) {
    if (roll <= 25) return 'clear';
    if (roll <= 45) return 'partly_cloudy';
    if (roll <= 62) return 'cloudy';
    if (roll <= 78) return 'overcast';
    if (roll <= 89) return 'light_rain';
    if (roll <= 96) return 'heavy_rain';
    return 'storm';
}

function clampInt(value, min, max, fallback) {
    const number = Math.floor(Number(value));
    if (!Number.isFinite(number)) return fallback;
    return Math.max(min, Math.min(max, number));
}
