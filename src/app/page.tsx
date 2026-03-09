import {
  buildDashboardOverview,
  getMarketQuotes,
  marketGroups,
  type MarketQuote,
} from "@/lib/market-data";
import { generateMarketSummary } from "@/lib/market-summary";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const panelClass =
  "rounded-[28px] border border-white/75 bg-[var(--card)] shadow-[0_22px_70px_rgba(22,34,46,0.08)] backdrop-blur-xl";

export default async function Home() {
  const quotes = await getMarketQuotes();
  const overview = buildDashboardOverview(quotes);
  const summary = await generateMarketSummary(quotes, overview);
  const renderedAt = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date());

  const groupedQuotes = marketGroups.map((group) => ({
    group,
    quotes: quotes.filter((quote) => quote.group === group),
  }));

  const benchmarkQuotes = quotes.filter(
    (quote) => quote.id === "sp500" || quote.id === "nasdaq",
  );

  return (
    <main className="min-h-screen px-5 py-6 sm:px-8 lg:px-10 lg:py-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <section
          className="animate-rise relative overflow-hidden rounded-[34px] border border-white/70 bg-[linear-gradient(135deg,rgba(255,255,255,0.86),rgba(255,255,255,0.6))] p-6 shadow-[0_24px_80px_rgba(22,34,46,0.08)] sm:p-8 lg:p-10"
          style={{ animationDelay: "40ms" }}
        >
          <div className="animate-glow absolute -left-16 top-10 h-52 w-52 rounded-full bg-[rgba(184,137,68,0.26)] blur-3xl" />
          <div className="animate-glow absolute right-0 top-0 h-60 w-60 rounded-full bg-[rgba(15,107,102,0.16)] blur-3xl" />

          <div className="relative grid gap-8 lg:grid-cols-[1.35fr_0.95fr]">
            <div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">
                <span className="rounded-full bg-white/75 px-3 py-1 text-[var(--accent)]">
                  Market Compass
                </span>
                <span className="rounded-full border border-[var(--line)] px-3 py-1">
                  13 tracked markets
                </span>
                <span className="rounded-full border border-[var(--line)] px-3 py-1">
                  Live on refresh
                </span>
              </div>

              <h1 className="mt-6 max-w-4xl text-4xl font-semibold tracking-[-0.04em] text-[var(--foreground)] sm:text-5xl lg:text-[3.55rem]">
                A clean stock tracker dashboard with an AI-generated market brief.
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-8 text-[var(--muted)] sm:text-lg">
                Follow IBIT, VOO, NVDA, CTAS, BRK-B, VXUS, META, SCHG, QQM,
                TSLA, SPY, the S&amp;P 500, and NASDAQ in one polished daily view.
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <HeroStat
                  label="Market tone"
                  value={overview.marketTone}
                  hint={`${overview.confidenceLabel} signal confidence`}
                />
                <HeroStat
                  label="Breadth"
                  value={`${overview.advancers}/${quotes.length} up`}
                  hint={`${Math.round(overview.breadthPercent)}% positive participation`}
                />
                <HeroStat
                  label="Average move"
                  value={formatSignedPercent(overview.averageChangePercent)}
                  hint={`${formatSignedPercent(overview.volatilityPercent)} average intraday range`}
                />
                <HeroStat
                  label="Source session"
                  value={overview.updatedSession}
                  hint={`Rendered ${renderedAt}`}
                />
              </div>
            </div>

            <aside className={`${panelClass} animate-rise relative p-6 sm:p-7`} style={{ animationDelay: "140ms" }}>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
                    AI Summary
                  </p>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    Signal-driven brief with optional OpenAI enhancement.
                  </p>
                </div>
                <span className={stanceClass(summary.stance)}>{summary.stance}</span>
              </div>

              <h2 className="mt-5 text-2xl font-semibold tracking-[-0.03em] text-[var(--foreground)] sm:text-[1.9rem]">
                {summary.headline}
              </h2>

              <div className="mt-5 flex flex-wrap gap-3 text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
                <span className="rounded-full bg-[rgba(15,107,102,0.08)] px-3 py-1">
                  Confidence {summary.confidence}
                </span>
                <span className="rounded-full bg-[rgba(184,137,68,0.12)] px-3 py-1">
                  Group leader {overview.groupLeader}
                </span>
                <span className="rounded-full bg-white/80 px-3 py-1">
                  {summary.source === "openai" ? "OpenAI-backed" : "Fallback brief"}
                </span>
              </div>

              <div className="mt-6 space-y-4 text-sm leading-7 text-[var(--muted)] sm:text-[0.96rem]">
                {summary.bullets.map((bullet) => (
                  <p key={bullet}>{bullet}</p>
                ))}
              </div>
            </aside>
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-[1.55fr_0.95fr]">
          <div className="space-y-6">
            <section className="animate-rise" style={{ animationDelay: "220ms" }}>
              <div className="mb-4 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                    Benchmarks
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--foreground)]">
                    Core index pulse
                  </h3>
                </div>
                <p className="text-sm text-[var(--muted)]">
                  Broad benchmarks anchor the session read.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {benchmarkQuotes.map((quote) => (
                  <BenchmarkCard key={quote.id} quote={quote} />
                ))}
              </div>
            </section>

            <section className="grid gap-5 lg:grid-cols-3">
              {groupedQuotes.map(({ group, quotes: groupQuotes }, index) => (
                <div
                  key={group}
                  className={`${panelClass} animate-rise p-5 sm:p-6`}
                  style={{ animationDelay: `${280 + index * 70}ms` }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                        {group}
                      </p>
                      <h3 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[var(--foreground)]">
                        {group === "Benchmarks"
                          ? "Reference layer"
                          : group === "Growth & Momentum"
                            ? "Leadership focus"
                            : "Diversified ballast"}
                      </h3>
                    </div>
                    <span className="rounded-full bg-white/85 px-3 py-1 font-mono text-xs text-[var(--muted)]">
                      {formatSignedPercent(overview.groupPerformance[group])}
                    </span>
                  </div>

                  <div className="mt-5 space-y-3">
                    {groupQuotes.map((quote) => (
                      <MarketRow key={quote.id} quote={quote} />
                    ))}
                  </div>
                </div>
              ))}
            </section>
          </div>

          <div className="space-y-6">
            <section className={`${panelClass} animate-rise p-6`} style={{ animationDelay: "250ms" }}>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                Market Pulse
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--foreground)]">
                Session scoreboard
              </h3>

              <div className="mt-6 space-y-5">
                <ScoreRow label="Advancers" value={`${overview.advancers}`} accent="positive" />
                <ScoreRow label="Decliners" value={`${overview.decliners}`} accent="negative" />
                <ScoreRow
                  label="Biggest winner"
                  value={overview.strongest ? overview.strongest.ticker : "--"}
                  detail={overview.strongest ? formatSignedPercent(overview.strongest.changePercent) : undefined}
                  accent="positive"
                />
                <ScoreRow
                  label="Main laggard"
                  value={overview.weakest ? overview.weakest.ticker : "--"}
                  detail={overview.weakest ? formatSignedPercent(overview.weakest.changePercent) : undefined}
                  accent="negative"
                />
                <ScoreRow
                  label="Most active"
                  value={overview.busiest ? overview.busiest.ticker : "--"}
                  detail={overview.busiest ? formatVolume(overview.busiest.volume) : undefined}
                />
              </div>
            </section>

            <section className={`${panelClass} animate-rise p-6`} style={{ animationDelay: "340ms" }}>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                Rotation View
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--foreground)]">
                Relative strength by bucket
              </h3>

              <div className="mt-6 space-y-4">
                {marketGroups.map((group) => (
                  <GroupMeter
                    key={group}
                    group={group}
                    value={overview.groupPerformance[group]}
                    leader={group === overview.groupLeader}
                  />
                ))}
              </div>

              <p className="mt-5 text-sm leading-7 text-[var(--muted)]">
                {overview.groupLeader} leads while {overview.groupLagging.toLowerCase()} lags,
                which helps frame where momentum is broadening and where conviction is thinning.
              </p>
            </section>

            <section className={`${panelClass} animate-rise p-6`} style={{ animationDelay: "420ms" }}>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                What To Watch
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--foreground)]">
                Next decision points
              </h3>

              <div className="mt-5 space-y-3">
                {summary.watchlist.map((item) => (
                  <div
                    key={item}
                    className="rounded-2xl border border-white/80 bg-[var(--card-strong)] px-4 py-3 text-sm leading-7 text-[var(--muted)]"
                  >
                    {item}
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-2xl border border-dashed border-[var(--line)] px-4 py-4 text-sm leading-7 text-[var(--muted)]">
                Data source: Stooq. The AI brief is generated server-side and falls back to the
                built-in market engine if the model call is unavailable.
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

function HeroStat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-[24px] border border-white/75 bg-[rgba(255,255,255,0.74)] px-4 py-4 shadow-[0_18px_50px_rgba(22,34,46,0.05)]">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
        {label}
      </p>
      <p className="mt-3 text-xl font-semibold tracking-[-0.03em] text-[var(--foreground)]">
        {value}
      </p>
      <p className="mt-1 text-sm text-[var(--muted)]">{hint}</p>
    </div>
  );
}

function BenchmarkCard({ quote }: { quote: MarketQuote }) {
  return (
    <article className={`${panelClass} overflow-hidden p-6`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
            {quote.kind}
          </p>
          <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--foreground)]">
            {quote.ticker}
          </h3>
          <p className="mt-2 text-sm text-[var(--muted)]">{quote.name}</p>
        </div>
        <span className={changePillClass(quote.changePercent)}>{formatSignedPercent(quote.changePercent)}</span>
      </div>

      <div className="mt-7 flex items-end justify-between gap-6">
        <div>
          <p className="font-mono text-4xl font-semibold tracking-[-0.04em] text-[var(--foreground)]">
            {formatPrice(quote.close)}
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">{quote.description}</p>
        </div>
        <div className="text-right text-sm leading-7 text-[var(--muted)]">
          <div>Open {formatPrice(quote.open)}</div>
          <div>Day range {formatPrice(quote.low)} - {formatPrice(quote.high)}</div>
        </div>
      </div>

      <div className="mt-6 h-2 rounded-full bg-[rgba(24,34,47,0.08)]">
        <div
          className={`h-2 rounded-full ${quote.changePercent !== null && quote.changePercent >= 0 ? "bg-[var(--positive)]" : "bg-[var(--negative)]"}`}
          style={{ width: `${Math.max((quote.rangePosition ?? 0.5) * 100, 8)}%` }}
        />
      </div>
    </article>
  );
}

function MarketRow({ quote }: { quote: MarketQuote }) {
  return (
    <div className="rounded-[22px] border border-white/80 bg-[var(--card-strong)] p-4 shadow-[0_14px_35px_rgba(22,34,46,0.04)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold text-[var(--accent)]">{quote.ticker}</span>
            <span className="rounded-full bg-[rgba(24,34,47,0.06)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
              {quote.kind}
            </span>
          </div>
          <p className="mt-2 text-sm font-medium text-[var(--foreground)]">{quote.name}</p>
          <p className="mt-1 text-sm text-[var(--muted)]">{quote.description}</p>
          {quote.sourceNote ? (
            <p className="mt-2 text-xs font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
              {quote.sourceNote}
            </p>
          ) : null}
        </div>

        <div className="text-right">
          <p className="font-mono text-lg font-semibold text-[var(--foreground)]">
            {formatPrice(quote.close)}
          </p>
          <span className={changePillClass(quote.changePercent)}>
            {formatSignedPercent(quote.changePercent)}
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-[var(--muted)]">
        <div>Move {formatSignedCurrency(quote.change)}</div>
        <div className="text-right">Volume {formatVolume(quote.volume)}</div>
      </div>

      <div className="mt-3 h-1.5 rounded-full bg-[rgba(24,34,47,0.08)]">
        <div
          className={`h-1.5 rounded-full ${quote.changePercent !== null && quote.changePercent >= 0 ? "bg-[var(--positive)]" : "bg-[var(--negative)]"}`}
          style={{ width: `${Math.max((quote.rangePosition ?? 0.5) * 100, 10)}%` }}
        />
      </div>
    </div>
  );
}

function ScoreRow({
  label,
  value,
  detail,
  accent,
}: {
  label: string;
  value: string;
  detail?: string;
  accent?: "positive" | "negative";
}) {
  const dotClass =
    accent === "positive"
      ? "bg-[var(--positive)]"
      : accent === "negative"
        ? "bg-[var(--negative)]"
        : "bg-[rgba(24,34,47,0.22)]";

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/75 bg-[var(--card-strong)] px-4 py-3">
      <div className="flex items-center gap-3">
        <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} />
        <p className="text-sm font-medium text-[var(--foreground)]">{label}</p>
      </div>
      <div className="text-right">
        <p className="font-mono text-sm font-semibold text-[var(--foreground)]">{value}</p>
        {detail ? <p className="text-xs text-[var(--muted)]">{detail}</p> : null}
      </div>
    </div>
  );
}

function GroupMeter({
  group,
  value,
  leader,
}: {
  group: string;
  value: number;
  leader: boolean;
}) {
  const width = Math.min(Math.abs(value) * 18 + 18, 100);
  const positive = value >= 0;

  return (
    <div>
      <div className="flex items-center justify-between gap-4 text-sm">
        <p className="font-medium text-[var(--foreground)]">
          {group} {leader ? "- leader" : ""}
        </p>
        <p className="font-mono text-[var(--muted)]">{formatSignedPercent(value)}</p>
      </div>
      <div className="mt-2 h-2 rounded-full bg-[rgba(24,34,47,0.08)]">
        <div
          className={`h-2 rounded-full ${positive ? "bg-[var(--positive)]" : "bg-[var(--negative)]"}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

function formatPrice(value: number | null): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "--";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 1000 ? 0 : 2,
    minimumFractionDigits: value >= 1000 ? 0 : 2,
  }).format(value);
}

function formatSignedPercent(value: number | null): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "--";
  }

  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function formatSignedCurrency(value: number | null): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "--";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
    signDisplay: "always",
  }).format(value);
}

function formatVolume(value: number | null): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "--";
  }

  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function changePillClass(value: number | null): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "rounded-full bg-[rgba(24,34,47,0.06)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]";
  }

  return value >= 0
    ? "rounded-full bg-[rgba(31,122,85,0.12)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--positive)]"
    : "rounded-full bg-[rgba(186,74,58,0.12)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--negative)]";
}

function stanceClass(stance: string): string {
  if (stance.toLowerCase().includes("constructive")) {
    return "rounded-full bg-[rgba(31,122,85,0.12)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--positive)]";
  }

  if (stance.toLowerCase().includes("defensive")) {
    return "rounded-full bg-[rgba(186,74,58,0.12)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--negative)]";
  }

  return "rounded-full bg-[rgba(184,137,68,0.14)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-warm)]";
}
