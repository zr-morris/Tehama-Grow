import { Code, Lock, Mountain } from 'lucide-react';
import { DATA_SOURCES } from '../data/sources';
import { REPO_URL, SITE_NAME } from '../config';
import { ExtLink } from './ui';
import { Logo } from './Header';

export function Footer() {
  return (
    <footer id="about" className="mt-10 border-t border-white/[0.06] pt-10">
      <div className="grid gap-8 lg:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5">
            <Logo />
            <span className="display text-2xl text-white">{SITE_NAME}</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-white/60">
            A free garden and orchard planner for Tehama County, California. It turns long-term weather records and University of California research into a care calendar for your
            exact spot.
          </p>
          <p className="mt-4 flex gap-2 text-[0.8rem] leading-relaxed text-white/60">
            <Lock className="mt-0.5 size-4 shrink-0 text-lime" />
            <span>
              No accounts, cookies or analytics, and nothing is saved on a server. Your choices live only in this page’s address, so bookmark it to come back. To show live weather and
              soil, your browser asks the public services listed here directly, so they see your pin’s coordinates the way any website request would.
            </span>
          </p>
          <p className="mt-3 flex gap-2 text-[0.8rem] leading-relaxed text-white/60">
            <Code className="mt-0.5 size-4 shrink-0 text-lime" />
            <span>
              Open source under the MIT License.{' '}
              {REPO_URL ? <ExtLink href={REPO_URL}>Source code</ExtLink> : 'Source code ships with this site.'} PDFs are built on your device.
            </span>
          </p>
        </div>
        <div>
          <p className="eyebrow mb-3 flex items-center gap-2">
            <Mountain className="size-3" /> How the zones work
          </p>
          <div className="space-y-2.5 text-[0.8rem] leading-relaxed text-white/60">
            <p>
              The county is split into six growing zones by elevation, from a 90 m terrain model: valley floor below about 500 ft, low foothills to about 1,500 ft, upper foothills to
              about 3,600 ft, and mountains above. The valley floor is split again by the Sacramento River and at latitude 40° (about Tehama), because the climate east of the river and
              around Corning differs from Red Bluff’s.
            </p>
            <p>
              Each zone gets frost dates from its nearest long-record NOAA station, and chill, heat and soil-warming dates modeled from 11 to 20 years of hourly ERA5 reanalysis. Task
              dates are tied to those zone dates (for example “spray after leaf fall” or “plant when soil reaches 60°F”), so the same task lands weeks later in Manton than in Corning.
            </p>
            <p>
              These are planning estimates from long-term averages, and your yard may differ: low spots frost more, slopes less. Always follow the product label for any spray.
            </p>
          </div>
        </div>
        <div>
          <p className="eyebrow mb-3">Data &amp; research</p>
          <ul className="space-y-2">
            {DATA_SOURCES.map((d) => (
              <li key={d.name} className="text-[0.76rem] leading-snug">
                <ExtLink href={d.url}>{d.name}</ExtLink>
                <span className="block text-fog">{d.use}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-10 pb-4 font-mono text-[0.62rem] uppercase tracking-wider text-white/30">
        {SITE_NAME} · Made for Tehama County growers · Not affiliated with UC, USDA or NOAA
      </p>
    </footer>
  );
}
