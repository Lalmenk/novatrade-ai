# NovaTrade AI — Prototype v0.1

A mobile-friendly, manual-signal dashboard prototype. It analyses OHLC candle data and shows a transparent technical setup score. It does **not** connect to Quotex, fetch live prices, place trades, or contain a trained AI model.

## Run

Open `index.html` in a modern browser, or publish the repository with GitHub Pages. No build tools or dependencies are required.

## Use

1. Choose an asset label.
2. Select **Load demo candles** to test the interface (these are randomly generated synthetic candles, not market data).
3. Or import a CSV containing `open,high,low,close` columns; an optional `time` or `timestamp` column is supported.
4. Select **Analyse Market**.

## Current analysis logic

The prototype compares EMA(9)/EMA(21), a simplified MACD direction, RSI(14), and the latest candle body. It issues UP or DOWN only when the directional vote gap is at least two and the score is at least 75/100; otherwise it returns WAIT. The score is a rule-agreement score, **not a probability of winning** and not measured accuracy.

## Data integration status

Quotex does not appear to publish an official public developer API. Any third-party data service is independent and must be evaluated for coverage, latency, pricing, terms, and accuracy before integration. OTC quotes are broker-specific; ordinary forex data is not a substitute for Quotex OTC candles. Do not provide Quotex passwords, session cookies, or SSIDs to unofficial services.

The next engineering step is to add a server-side data adapter for a vetted, read-only source and validate its symbol catalogue, timestamps, candle continuity, and historical results. Keep API keys on the server, never in browser JavaScript or a public GitHub repository.

## CSV example

```csv
time,open,high,low,close
2026-12-08T10:00:00Z,100.0,100.2,99.9,100.1
```

## Safety

This is an educational prototype, not financial advice. Binary/fixed-time options are high risk. Test on historical data and a demo account; never assume a high confidence score means a high win rate.
