export type MarketGroup = "Benchmarks" | "Growth & Momentum" | "Core & Quality";

export type MarketKind = "ETF" | "Stock" | "Index";

type MarketDefinition = {
  id: string;
  ticker: string;
  name: string;
  sourceSymbol: string;
  group: MarketGroup;
  kind: MarketKind;
  description: string;
  sourceNote?: string;
};

export type MarketQuote = MarketDefinition & {
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
  change: number | null;
  changePercent: number | null;
  intradayRangePercent: number | null;
  rangePosition: number | null;
  sessionLabel: string;
  sessionSortKey: number | null;
  sourceStatus: "live" | "unavailable";
};

export type DashboardOverview = {
  advancers: number;
  decliners: number;
  unchanged: number;
  breadthPercent: number;
  averageChangePercent: number;
  volatilityPercent: number;
  marketTone: "Constructive" | "Balanced" | "Defensive";
  confidenceLabel: "High" | "Moderate" | "Watchful";
  strongest: MarketQuote | null;
  weakest: MarketQuote | null;
  busiest: MarketQuote | null;
  benchmarkSpread: number;
  groupPerformance: Record<MarketGroup, number>;
  groupLeader: MarketGroup;
  groupLagging: MarketGroup;
  updatedSession: string;
};

export const marketGroups: MarketGroup[] = [
  "Benchmarks",
  "Growth & Momentum",
  "Core & Quality",
];

const marketDefinitions: MarketDefinition[] = [
  {
    id: "sp500",
    ticker: "S&P 500",
    name: "S&P 500 Index",
    sourceSymbol: "^spx",
    group: "Benchmarks",
    kind: "Index",
    description: "Broad U.S. large-cap benchmark.",
  },
  {
    id: "nasdaq",
    ticker: "NASDAQ",
    name: "Nasdaq Composite",
    sourceSymbol: "^ndq",
    group: "Benchmarks",
    kind: "Index",
    description: "Tech-heavy growth benchmark.",
  },
  {
    id: "spy",
    ticker: "SPY",
    name: "SPDR S&P 500 ETF Trust",
    sourceSymbol: "spy.us",
    group: "Benchmarks",
    kind: "ETF",
    description: "Liquid proxy for the S&P 500.",
  },
  {
    id: "voo",
    ticker: "VOO",
    name: "Vanguard S&P 500 ETF",
    sourceSymbol: "voo.us",
    group: "Benchmarks",
    kind: "ETF",
    description: "Low-cost core large-cap exposure.",
  },
  {
    id: "nvda",
    ticker: "NVDA",
    name: "Nvidia",
    sourceSymbol: "nvda.us",
    group: "Growth & Momentum",
    kind: "Stock",
    description: "AI infrastructure and semiconductor leader.",
  },
  {
    id: "meta",
    ticker: "META",
    name: "Meta Platforms",
    sourceSymbol: "meta.us",
    group: "Growth & Momentum",
    kind: "Stock",
    description: "Platform scale with AI monetization leverage.",
  },
  {
    id: "tsla",
    ticker: "TSLA",
    name: "Tesla",
    sourceSymbol: "tsla.us",
    group: "Growth & Momentum",
    kind: "Stock",
    description: "High-beta EV and autonomy exposure.",
  },
  {
    id: "schg",
    ticker: "SCHG",
    name: "Schwab U.S. Large-Cap Growth ETF",
    sourceSymbol: "schg.us",
    group: "Growth & Momentum",
    kind: "ETF",
    description: "Concentrated large-cap growth basket.",
  },
  {
    id: "qqm",
    ticker: "QQM",
    name: "Invesco Nasdaq 100 ETF",
    sourceSymbol: "qqqm.us",
    group: "Growth & Momentum",
    kind: "ETF",
    description: "Nasdaq-heavy momentum exposure.",
    sourceNote: "Mapped to QQQM for live pricing.",
  },
  {
    id: "ibit",
    ticker: "IBIT",
    name: "iShares Bitcoin Trust",
    sourceSymbol: "ibit.us",
    group: "Core & Quality",
    kind: "ETF",
    description: "Alternative beta linked to Bitcoin pricing.",
  },
  {
    id: "vxus",
    ticker: "VXUS",
    name: "Vanguard Total International Stock ETF",
    sourceSymbol: "vxus.us",
    group: "Core & Quality",
    kind: "ETF",
    description: "Broad developed and emerging market exposure.",
  },
  {
    id: "ctas",
    ticker: "CTAS",
    name: "Cintas",
    sourceSymbol: "ctas.us",
    group: "Core & Quality",
    kind: "Stock",
    description: "Quality services compounder with steady margins.",
  },
  {
    id: "brkb",
    ticker: "BRK-B",
    name: "Berkshire Hathaway Class B",
    sourceSymbol: "brk-b.us",
    group: "Core & Quality",
    kind: "Stock",
    description: "Diversified cash-flow and insurance bellwether.",
  },
];

export async function getMarketQuotes(): Promise<MarketQuote[]> {
  return Promise.all(marketDefinitions.map((market) => fetchMarketQuote(market)));
}

export function buildDashboardOverview(quotes: MarketQuote[]): DashboardOverview {
  const liveQuotes = quotes.filter((quote) => quote.sourceStatus === "live");
  const movers = liveQuotes.filter(hasChangePercent);
  const liquidQuotes = liveQuotes.filter(hasVolume);

  const advancers = movers.filter((quote) => (quote.changePercent ?? 0) > 0.15).length;
  const decliners = movers.filter((quote) => (quote.changePercent ?? 0) < -0.15).length;
  const unchanged = Math.max(movers.length - advancers - decliners, 0);
  const breadthPercent = movers.length ? (advancers / movers.length) * 100 : 0;

  const strongest =
    [...movers].sort(
      (left, right) => (right.changePercent ?? 0) - (left.changePercent ?? 0),
    )[0] ?? null;

  const weakest =
    [...movers].sort(
      (left, right) => (left.changePercent ?? 0) - (right.changePercent ?? 0),
    )[0] ?? null;

  const busiest =
    [...liquidQuotes].sort((left, right) => (right.volume ?? 0) - (left.volume ?? 0))[0] ??
    null;

  const groupPerformance = marketGroups.reduce<Record<MarketGroup, number>>(
    (accumulator, group) => {
      accumulator[group] = average(
        liveQuotes
          .filter((quote) => quote.group === group)
          .map((quote) => quote.changePercent),
      );

      return accumulator;
    },
    {
      Benchmarks: 0,
      "Growth & Momentum": 0,
      "Core & Quality": 0,
    },
  );

  const benchmarkQuotes = liveQuotes.filter((quote) => quote.group === "Benchmarks");
  const benchmarkAverage = average(benchmarkQuotes.map((quote) => quote.changePercent));
  const averageChangePercent = average(movers.map((quote) => quote.changePercent));
  const volatilityPercent = average(liveQuotes.map((quote) => quote.intradayRangePercent));

  const sp500 = liveQuotes.find((quote) => quote.id === "sp500");
  const nasdaq = liveQuotes.find((quote) => quote.id === "nasdaq");
  const benchmarkSpread = (nasdaq?.changePercent ?? 0) - (sp500?.changePercent ?? 0);

  const toneScore = benchmarkAverage * 0.8 + averageChangePercent * 0.45 + (breadthPercent - 50) / 18;

  let marketTone: DashboardOverview["marketTone"] = "Balanced";

  if (toneScore >= 0.8) {
    marketTone = "Constructive";
  } else if (toneScore <= -0.45) {
    marketTone = "Defensive";
  }

  const alignedBenchmarks =
    sp500 !== undefined &&
    nasdaq !== undefined &&
    sp500.changePercent !== null &&
    nasdaq.changePercent !== null &&
    Math.sign(sp500.changePercent) === Math.sign(nasdaq.changePercent);

  const participationStrength = Math.abs(breadthPercent - 50);

  let confidenceLabel: DashboardOverview["confidenceLabel"] = "Moderate";

  if (alignedBenchmarks && participationStrength >= 15) {
    confidenceLabel = "High";
  } else if (!alignedBenchmarks && participationStrength < 10) {
    confidenceLabel = "Watchful";
  }

  const latestQuote =
    [...liveQuotes].sort((left, right) => (right.sessionSortKey ?? 0) - (left.sessionSortKey ?? 0))[0] ??
    null;

  const rankedGroups = [...marketGroups].sort(
    (left, right) => groupPerformance[right] - groupPerformance[left],
  );

  return {
    advancers,
    decliners,
    unchanged,
    breadthPercent,
    averageChangePercent,
    volatilityPercent,
    marketTone,
    confidenceLabel,
    strongest,
    weakest,
    busiest,
    benchmarkSpread,
    groupPerformance,
    groupLeader: rankedGroups[0],
    groupLagging: rankedGroups[rankedGroups.length - 1],
    updatedSession: latestQuote?.sessionLabel ?? "Source session unavailable",
  };
}

async function fetchMarketQuote(market: MarketDefinition): Promise<MarketQuote> {
  try {
    const response = await fetch(
      `https://stooq.com/q/l/?s=${encodeURIComponent(market.sourceSymbol)}&i=d`,
      {
        cache: "no-store",
        headers: {
          Accept: "text/plain, */*",
          "User-Agent": "Mozilla/5.0 Market Compass/1.0",
        },
        signal: AbortSignal.timeout(8000),
      },
    );

    if (!response.ok) {
      return createUnavailableQuote(market);
    }

    const rawQuote = (await response.text()).trim();
    return parseMarketQuote(market, rawQuote);
  } catch {
    return createUnavailableQuote(market);
  }
}

function parseMarketQuote(market: MarketDefinition, rawQuote: string): MarketQuote {
  const [symbol, date, time, open, high, low, close, volume] = rawQuote.split(",");

  const openValue = parseNumeric(open);
  const highValue = parseNumeric(high);
  const lowValue = parseNumeric(low);
  const closeValue = parseNumeric(close);
  const volumeValue = parseNumeric(volume);

  if (
    !symbol ||
    openValue === null ||
    highValue === null ||
    lowValue === null ||
    closeValue === null
  ) {
    return createUnavailableQuote(market);
  }

  const change = closeValue - openValue;
  const changePercent = openValue === 0 ? 0 : (change / openValue) * 100;
  const intradayRangePercent = openValue === 0 ? 0 : ((highValue - lowValue) / openValue) * 100;
  const rangePosition =
    highValue === lowValue ? 0.5 : (closeValue - lowValue) / (highValue - lowValue);

  return {
    ...market,
    open: openValue,
    high: highValue,
    low: lowValue,
    close: closeValue,
    volume: volumeValue,
    change,
    changePercent,
    intradayRangePercent,
    rangePosition: clamp(rangePosition, 0, 1),
    sessionLabel: formatSessionLabel(date, time),
    sessionSortKey: parseSessionSortKey(date, time),
    sourceStatus: "live",
  };
}

function createUnavailableQuote(market: MarketDefinition): MarketQuote {
  return {
    ...market,
    open: null,
    high: null,
    low: null,
    close: null,
    volume: null,
    change: null,
    changePercent: null,
    intradayRangePercent: null,
    rangePosition: null,
    sessionLabel: "Source session unavailable",
    sessionSortKey: null,
    sourceStatus: "unavailable",
  };
}

function parseNumeric(value?: string): number | null {
  if (!value || value === "N/D") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseSessionSortKey(date?: string, time?: string): number | null {
  if (!date || !time || date === "N/D" || time === "N/D") {
    return null;
  }

  const parsed = Number(`${date}${time}`);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatSessionLabel(date?: string, time?: string): string {
  if (!date || !time || date === "N/D" || time === "N/D") {
    return "Source session unavailable";
  }

  const year = date.slice(0, 4);
  const month = date.slice(4, 6);
  const day = date.slice(6, 8);
  const hour = time.slice(0, 2);
  const minute = time.slice(2, 4);

  const parsedDate = new Date(`${year}-${month}-${day}T${hour}:${minute}:00Z`);

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(parsedDate);
}

function average(values: Array<number | null | undefined>): number {
  const validValues = values.filter(
    (value): value is number => typeof value === "number" && Number.isFinite(value),
  );

  if (!validValues.length) {
    return 0;
  }

  return validValues.reduce((sum, value) => sum + value, 0) / validValues.length;
}

function hasChangePercent(quote: MarketQuote): boolean {
  return typeof quote.changePercent === "number" && Number.isFinite(quote.changePercent);
}

function hasVolume(quote: MarketQuote): boolean {
  return typeof quote.volume === "number" && Number.isFinite(quote.volume);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
