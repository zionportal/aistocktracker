import "server-only";

import type { DashboardOverview, MarketGroup, MarketQuote } from "@/lib/market-data";
import {
  OPENAI_API_KEY,
  OPENAI_BASE_URL,
  OPENAI_MODEL,
} from "@/lib/openai-config";

export type MarketSummary = {
  headline: string;
  stance: string;
  confidence: string;
  bullets: string[];
  watchlist: string[];
  source: "openai" | "fallback";
};

export async function generateMarketSummary(
  quotes: MarketQuote[],
  overview: DashboardOverview,
): Promise<MarketSummary> {
  const aiSummary = await tryGenerateOpenAiSummary(quotes, overview);

  if (aiSummary) {
    return aiSummary;
  }

  return buildFallbackSummary(quotes, overview);
}

async function tryGenerateOpenAiSummary(
  quotes: MarketQuote[],
  overview: DashboardOverview,
): Promise<MarketSummary | null> {
  const apiKey = OPENAI_API_KEY;

  if (!apiKey) {
    return null;
  }

  const baseUrl = OPENAI_BASE_URL.replace(/\/$/, "");
  const model = OPENAI_MODEL;

  const quoteDigest = quotes.map((quote) => ({
    ticker: quote.ticker,
    name: quote.name,
    group: quote.group,
    changePercent: quote.changePercent,
    change: quote.change,
    close: quote.close,
    volume: quote.volume,
    sourceStatus: quote.sourceStatus,
  }));

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 350,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are a market analyst. Return valid JSON only with keys headline, stance, confidence, bullets, and watchlist. bullets and watchlist must each contain exactly 3 short strings. Keep it professional, concise, and grounded in the provided data.",
          },
          {
            role: "user",
            content: JSON.stringify({
              overview,
              quotes: quoteDigest,
            }),
          },
        ],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (typeof content !== "string") {
      return null;
    }

    const parsed = JSON.parse(content) as Partial<MarketSummary>;

    if (!isValidSummary(parsed)) {
      return null;
    }

    return {
      headline: normalizeText(parsed.headline, 120),
      stance: normalizeText(parsed.stance, 32),
      confidence: normalizeText(parsed.confidence, 24),
      bullets: parsed.bullets.slice(0, 3).map((bullet) => normalizeText(bullet, 180)),
      watchlist: parsed.watchlist
        .slice(0, 3)
        .map((item) => normalizeText(item, 120)),
      source: "openai",
    };
  } catch {
    return null;
  }
}

function buildFallbackSummary(quotes: MarketQuote[], overview: DashboardOverview): MarketSummary {
  const strongest = overview.strongest;
  const weakest = overview.weakest;
  const sp500 = quotes.find((quote) => quote.id === "sp500");
  const nasdaq = quotes.find((quote) => quote.id === "nasdaq");
  const ibit = quotes.find((quote) => quote.id === "ibit");

  const leadershipText = strongest
    ? `${strongest.ticker} leads at ${formatSignedPercent(strongest.changePercent)}, keeping relative strength concentrated in ${strongest.group.toLowerCase()}.`
    : "Leadership is currently mixed across the watchlist.";

  const laggardText = weakest
    ? `${weakest.ticker} is the main drag at ${formatSignedPercent(weakest.changePercent)}, which raises the bar for broader follow-through.`
    : "No clear laggard is dominating the tape right now.";

  const benchmarkText =
    sp500 && nasdaq
      ? `${sp500.ticker} sits at ${formatSignedPercent(sp500.changePercent)} while ${nasdaq.ticker} is ${formatSignedPercent(nasdaq.changePercent)}, a ${formatSignedPercent(overview.benchmarkSpread)} spread in favor of ${overview.benchmarkSpread >= 0 ? "growth" : "broader market beta"}.`
      : "Benchmark data is partially unavailable, so the read stays more selective than definitive.";

  const toneHeadline = getHeadline(overview.marketTone, overview.groupLeader, strongest?.ticker);

  const breadthBullet =
    overview.marketTone === "Constructive"
      ? `Breadth is supportive with ${overview.advancers} of ${quotes.length} names moving higher, which keeps the session leaning risk-on rather than narrowly defensive.`
      : overview.marketTone === "Defensive"
        ? `Participation is softer with only ${overview.advancers} names advancing against ${overview.decliners} decliners, which keeps the tape cautious.`
        : `Breadth is balanced with ${overview.advancers} advancers, ${overview.decliners} decliners, and ${overview.unchanged} roughly flat names, so leadership matters more than index direction alone.`;

  const rotationBullet = `Rotation still favors ${overview.groupLeader.toLowerCase()} over ${overview.groupLagging.toLowerCase()}, with group averages of ${formatSignedPercent(overview.groupPerformance[overview.groupLeader])} versus ${formatSignedPercent(overview.groupPerformance[overview.groupLagging])}.`;

  const ibitWatch =
    ibit && ibit.changePercent !== null
      ? `IBIT is ${formatSignedPercent(ibit.changePercent)} and adds a higher-beta sentiment check alongside the equity signals.`
      : "IBIT data is not currently available, so crypto-linked risk appetite is harder to gauge.";

  return {
    headline: toneHeadline,
    stance: overview.marketTone,
    confidence: overview.confidenceLabel,
    bullets: [
      `${benchmarkText} ${breadthBullet}`,
      `${leadershipText} ${laggardText}`,
      `${rotationBullet} ${ibitWatch}`,
    ],
    watchlist: [
      strongest
        ? `${strongest.ticker}: momentum leader at ${formatSignedPercent(strongest.changePercent)}.`
        : "Momentum leader: unavailable.",
      weakest
        ? `${weakest.ticker}: weakest relative move at ${formatSignedPercent(weakest.changePercent)}.`
        : "Relative lag: unavailable.",
      `${overview.groupLeader}: strongest group right now.`,
    ],
    source: "fallback",
  };
}

function getHeadline(
  tone: DashboardOverview["marketTone"],
  leader: MarketGroup,
  strongestTicker?: string,
): string {
  if (tone === "Constructive") {
    return strongestTicker
      ? `${strongestTicker} helps keep the tape constructive.`
      : `${leader} keeps the tape constructive.`;
  }

  if (tone === "Defensive") {
    return strongestTicker
      ? `The market turns selective even with ${strongestTicker} showing strength.`
      : `The market tone softens and turns more selective.`;
  }

  return strongestTicker
    ? `Leadership is selective, with ${strongestTicker} still standing out.`
    : `Leadership is selective and conviction stays mixed.`;
}

function formatSignedPercent(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "--";
  }

  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function normalizeText(value: string, maxLength: number): string {
  const normalized = value.replace(/\s+/g, " ").trim();

  if (normalized.length <= maxLength) {
    return normalized;
  }

  return `${normalized.slice(0, Math.max(maxLength - 1, 1)).trimEnd()}...`;
}

function isValidSummary(summary: Partial<MarketSummary>): summary is MarketSummary {
  return (
    typeof summary.headline === "string" &&
    typeof summary.stance === "string" &&
    typeof summary.confidence === "string" &&
    Array.isArray(summary.bullets) &&
    summary.bullets.every((bullet) => typeof bullet === "string") &&
    Array.isArray(summary.watchlist) &&
    summary.watchlist.every((item) => typeof item === "string")
  );
}
