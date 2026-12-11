
/* NovaTrade AI Pro - Technical Analysis Engine */
(function (global) {
  function ema(values, period) {
    const k = 2 / (period + 1);
    let result = values[0];

    for (let i = 1; i < values.length; i++) {
      result = values[i] * k + result * (1 - k);
    }
    return result;
  }

  function rsi(values, period = 14) {
    if (values.length <= period) return null;

    let gains = 0;
    let losses = 0;

    for (let i = values.length - period; i < values.length; i++) {
      const change = values[i] - values[i - 1];
      if (change > 0) gains += change;
      else losses -= change;
    }

    if (losses === 0) return 100;
    const rs = gains / losses;
    return 100 - 100 / (1 + rs);
  }

  function bollinger(values, period = 20) {
    const sample = values.slice(-period);
    const middle = sample.reduce((a, b) => a + b, 0) / period;
    const variance = sample.reduce(
      (sum, value) => sum + Math.pow(value - middle, 2), 0
    ) / period;
    const deviation = Math.sqrt(variance);

    return {
      upper: middle + 2 * deviation,
      middle,
      lower: middle - 2 * deviation
    };
  }

  function analyse(candles) {
    if (!Array.isArray(candles) || candles.length < 30) {
      throw new Error("At least 30 valid candles are required.");
    }

    const closes = candles.map(c => Number(c.close));

    if (closes.some(v => !Number.isFinite(v))) {
      throw new Error("Invalid close values in candle data.");
    }

    const last = candles[candles.length - 1];
    const previous = candles[candles.length - 2];

    const e9 = ema(closes.slice(-60), 9);
    const e21 = ema(closes.slice(-80), 21);
    const fast = ema(closes.slice(-60), 12);
    const slow = ema(closes.slice(-60), 26);
    const macd = fast - slow;
    const rv = rsi(closes, 14);
    const bands = bollinger(closes, 20);
    const price = closes[closes.length - 1];

    let up = 0;
    let down = 0;
    const reasons = [];

    // EMA trend
    if (e9 > e21) {
      up++;
      reasons.push("EMA 9 is above EMA 21");
    } else if (e9 < e21) {
      down++;
      reasons.push("EMA 9 is below EMA 21");
    }

    // MACD momentum
    if (macd > 0) {
      up++;
      reasons.push("MACD momentum is positive");
    } else if (macd < 0) {
      down++;
      reasons.push("MACD momentum is negative");
    }

    // RSI momentum
    if (rv !== null && rv >= 52 && rv < 70) {
      up++;
      reasons.push("RSI supports upward momentum");
    } else if (rv !== null && rv <= 48 && rv > 30) {
      down++;
      reasons.push("RSI supports downward momentum");
    } else {
      reasons.push("RSI is neutral or near an extreme");
    }

    // Bollinger Band position
    if (price > bands.middle && price < bands.upper) {
      up++;
      reasons.push("Price is above the Bollinger middle band");
    } else if (price < bands.middle && price > bands.lower) {
      down++;
      reasons.push("Price is below the Bollinger middle band");
    } else {
      reasons.push("Price is near or outside a Bollinger Band");
    }

    // Candlestick direction and engulfing patterns
    const open = Number(last.open);
    const previousOpen = Number(previous.open);
    const previousClose = Number(previous.close);
    const bullish = price > open;
    const bearish = price < open;

    const bullishEngulfing =
      price > previousOpen &&
      open < previousClose &&
      previousClose < previousOpen;

    const bearishEngulfing =
      price < previousOpen &&
      open > previousClose &&
      previousClose > previousOpen;

    if (bullishEngulfing) {
      up++;
      reasons.push("Bullish engulfing pattern detected");
    } else if (bearishEngulfing) {
      down++;
      reasons.push("Bearish engulfing pattern detected");
    } else if (bullish) {
      up++;
      reasons.push("Latest candle closed bullish");
    } else if (bearish) {
      down++;
      reasons.push("Latest candle closed bearish");
    }

    const total = up + down;
    const lead = Math.max(up, down);
    const score = total
      ? Math.round((lead / total) * 100)
      : 50;

    let direction = "WAIT";

    if (up - down >= 2 && score >= 75) {
      direction = "UP";
    } else if (down - up >= 2 && score >= 75) {
      direction = "DOWN";
    }

    return {
      direction,
      score,
      up,
      down,
      rsi: rv,
      ema9: e9,
      ema21: e21,
      macd,
      bollinger: bands,
      reasons,
      close: price,
      timestamp: last.time || last.timestamp || new Date().toISOString()
    };
  }

  global.NovaEngine = { analyse };
})(window);
