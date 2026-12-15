import type { CalItem } from './engine';
import type { Forecast } from './live';
import { dayLabel, dayShort } from './wx';

export type Tone = 'frost' | 'heat' | 'rain' | 'good' | 'info';

export interface Insight {
  tone: Tone;
  title: string;
  body: string;
}

const r = Math.round;

/** Turns the 7-day forecast plus the tasks that are active right now into plain advice. */
export function insights(f: Forecast, active: CalItem[]): Insight[] {
  const out: Insight[] = [];
  const days = f.days.slice(0, 7);
  if (!days.length) return out;

  const hard = days.findIndex((d) => d.lo <= 28);
  const frost = days.findIndex((d) => d.lo <= 32);
  const near = days.findIndex((d) => d.lo <= 36);
  if (hard >= 0) {
    const d = days[hard];
    out.push({
      tone: 'frost',
      title: `Hard freeze ${dayLabel(d.date, hard)} night: low near ${r(d.lo)}°F`,
      body: 'Cover citrus, young avocados and other tender plants with frost cloth that reaches the ground, water dry soil the day before, and string old-style incandescent lights in young citrus. Bring potted plants under a roof.',
    });
  } else if (frost >= 0) {
    const d = days[frost];
    out.push({
      tone: 'frost',
      title: `Frost likely ${dayLabel(d.date, frost)} night: low near ${r(d.lo)}°F`,
      body: 'Cover frost-tender plants before sunset and uncover them in the morning. Water dry soil a day ahead, since moist soil holds more heat.',
    });
  } else if (near >= 0) {
    const d = days[near];
    out.push({
      tone: 'frost',
      title: `Cold night ${dayLabel(d.date, near)}: low near ${r(d.lo)}°F`,
      body: 'Forecast lows are for 6 ft above ground. On clear, calm nights, low spots and the ground itself can frost even at 36°F, so cover seedlings in hollows.',
    });
  }

  const hot = days.filter((d) => d.hi >= 100);
  if (hot.length) {
    const peak = Math.max(...hot.map((d) => d.hi));
    out.push({
      tone: 'heat',
      title: `${hot.length} day${hot.length > 1 ? 's' : ''} at 100°F or hotter (peak ${r(peak)}°F)`,
      body: 'Water deeply the day before the heat arrives, shade young transplants in the afternoon, and pick ripe fruit early in the morning.',
    });
  }

  const rain = days.reduce((s, d) => s + d.precip, 0);
  const et = days.reduce((s, d) => s + d.et0, 0);
  if (rain >= 0.25) {
    const wettest = days.reduce((a, b) => (b.precip > a.precip ? b : a));
    out.push({
      tone: 'rain',
      title: `About ${rain.toFixed(2)} in of rain this week`,
      body: `The wettest day is ${dayShort(wettest.date)} (${wettest.precip.toFixed(2)} in). ${rain >= et ? 'That covers what plants will use, so turn irrigation timers off.' : 'Cut irrigation back by about that much.'}`,
    });
  } else if (et >= 0.75) {
    out.push({
      tone: 'info',
      title: `Plants will use about ${et.toFixed(1)} in of water this week`,
      body: 'That is the reference evapotranspiration (ET0) for the next 7 days, with little or no rain to cover it. See the watering tables in the plant guides for gallons per tree.',
    });
  }

  if (active.some((it) => it.task.kind === 'spray')) {
    const good = days.filter((d, i) => {
      const next = days[i + 1];
      return d.precip < 0.02 && (d.pop ?? 0) < 30 && d.wind < 15 && d.lo > 34 && d.hi < 90 && (!next || next.precip < 0.1);
    });
    out.push(
      good.length
        ? {
            tone: 'good',
            title: `Spray window: ${good.slice(0, 3).map((d) => dayShort(d.date)).join(', ')}`,
            body: 'You have a spray task due. These days look dry for at least 24 hours, with little wind and no freeze or heat. Spray in the calm early morning.',
          }
        : {
            tone: 'info',
            title: 'No good spray day this week',
            body: 'You have a spray task due, but every day ahead brings rain, wind, frost or heat. Sprays need about 24 dry hours to work, so wait for a better window.',
          },
    );
  }

  return out;
}

export function soilHint(f: number): string {
  if (f < 40) return 'Too cold for seeds to sprout. Dormant trees are resting.';
  if (f < 50) return 'Cold. Peas, fava beans and spinach sprout slowly; hold off on most seeds.';
  if (f < 60) return 'Good for lettuce, peas, carrots, beets and other cool-season seeds.';
  if (f < 65) return 'Warm enough for beans and sweet corn.';
  return 'Warm. Squash, melons, cucumbers, peppers and basil take off.';
}
