/* NovaTrade AI Pro - ADX Enhanced Analysis Engine */
(function (global) {
  "use strict";

  function ema(values, period) {
    if (values.length < period) return null;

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
    const start = values.length - period;

    for (let i = start; i < values.length; i++) {
      const change = values[i] - values[i - 1];

      if (change > 0) gains += change;
      else losses -= change;
    }

    if (losses === 0) return gains === 0 ? 50 : 100;

    const rs = gains / losses;
    return 100 - 100 / (1 + rs);
  }

  function bollinger(values, period = 20) {
    if (values.length < period) return null;

    const sample = values.slice(-period);
    const middle =
      sample.reduce((sum, value) => sum + value, 0) / period;

    const variance =
      sample.reduce(
        (sum, value) => sum + Math.pow(value - middle, 2),
        0
      ) / period;

    const deviation = Math.sqrt(variance);

    return {
      upper: middle + 2 * deviation,
      middle: middle,
      lower: middle - 2 * deviation
    };
  }

  function calculateADX(candles, period = 14) {
    if (candles.length < period * 2 + 1) return null;

    let trSum = 0;
    let plusSum = 0;
    let minusSum = 0;
    const dxValues = [];

    for (let i = 1; i < candles.length; i++) {
      const current = candles[i];
      const previous = candles[i - 1];

      const high = Number(current.high);
      const low = Number(current.low);
      const previousClose = Number(previous.close);

      const upMove = high - Number(previous.high);
      const downMove = Number(previous.low) - low;

      const plusDM =
        upMove > downMove && upMove > 0 ? upMove : 0;

      const minusDM =
        downMove > upMove && downMove > 0 ? downMove : 0;

      const trueRange = Math.max(
        high - low,
        Math.abs(high - previousClose),
        Math.abs(low - previousClose)
      );

      if (i <= period) {
        trSum += trueRange;
        plusSum += plusDM;
        minusSum += minusDM;
      } else {
        trSum = trSum - trSum / period + trueRange;
        plusSum = plusSum - plusSum / period + plusDM;
        minusSum = minusSum - minusSum / period + minusDM;
      }

      if (i >= period) {
        const plusDI = trSum === 0 ? 0 : 100 * plusSum / trSum;
        const minusDI = trSum === 0 ? 0 : 100 * minusSum / trSum;
        const totalDI = plusDI + minusDI;

        const dx =
          totalDI === 0
            ? 0
            : 100 * Math.abs(plusDI - minusDI) / totalDI;

        dxValues.push(dx);
      }
    }

    if (dxValues.length < period) return null;

    const recentDX = dxValues.slice(-period);
    const adxValue =
      recentDX.reduce((sum, value) => sum + value, 0) / period;

    const plusDI = trSum === 0 ? 0 : 100 * plusSum / trSum;
    const minusDI = trSum === 0 ? 0 : 100 * minusSum / trSum;

    return {
      adx: adxValue,
      plusDI: plusDI,
      minusDI: minusDI
    };
  }

  function analyse(candles) {
    if (!Array.isArray(candles) || candles.length < 30) {
      throw new Error("At least 30 valid OHLC candles are required.");
    }

    const valid = candles.every(candle =>
      ["open", "high", "low", "close"].every(key =>
        Number.isFinite(Number(candle[key]))
      )
    );

    if (!valid) {
      throw new Error("Invalid OHLC candle data.");
    }

    const closes = candles.map(c => Number(c.close));
    const last = candles[candles.length - 1];
    const previous = candles[candles.length - 2];

    const ema9 = ema(closes, 9);
    const ema21 = ema(closes, 21);
    const macd = ema(closes, 12) - ema(closes, 26);
    const rv = rsi(closes, 14);
    const bands = bollinger(closes, 20);
    const adxData = calculateADX(candles, 14);

    const price = Number(last.close);
    const open = Number(last.open);
    const previousOpen = Number(previous.open);
    const previousClose = Number(previous.close);

    let up = 0;
    let down = 0;
    const reasons = [];

    // EMA trend
    if (ema9 > ema21) {
      up++;
      reasons.push("EMA 9 is above EMA 21");
    } else if (ema9 < ema21) {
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

    // Bollinger position
    if (price > bands.middle && price < bands.upper) {
      up++;
      reasons.push("Price is above the Bollinger middle band");
    } else if (price < bands.middle && price > bands.lower) {
      down++;
      reasons.push("Price is below the Bollinger middle band");
    } else {
      reasons.push("Price is near or outside a Bollinger band");
    }

    // Candlestick direction and engulfing patterns
    const bullish = price > open;
    const bearish = price < open;

    const bullishEngulfing =
      bullish &&
      previousClose < previousOpen &&
      price > previousOpen &&
      open < previousClose;

    const bearishEngulfing =
      bearish &&
      previousClose > previousOpen &&
      price < previousOpen &&
      open > previousClose;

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
    } else {
      reasons.push("Latest candle is neutral");
    }

    const total = up + down;
    const lead = Math.max(up, down);
    const score = total === 0 ? 50 : Math.round(lead / 5 * 100);

    let direction = "WAIT";
    let trendStrength = "Unavailable";

    if (adxData) {
      if (adxData.adx < 18) {
        trendStrength = "Weak";
      } else if (adxData.adx < 25) {
        trendStrength = "Developing";
      } else {
        trendStrength = "Strong";
      }

      reasons.push("ADX trend strength: " + trendStrength);
    }

    const adxAllowsUp =
      adxData &&
      adxData.adx >= 18 &&
      adxData.plusDI > adxData.minusDI;

    const adxAllowsDown =
      adxData &&
      adxData.adx >= 18 &&
      adxData.minusDI > adxData.plusDI;

    if (up - down >= 2 && score >= 75 && adxAllowsUp) {
      direction = "UP";
    } else if (
      down - up >= 2 &&
      score >= 75 &&
      adxAllowsDown
    ) {
      direction = "DOWN";
    } else {
      reasons.push("Insufficient trend confirmation: WAIT");
    }

    return {
      direction,
      score,
      up,
      down,
      rsi: rv,
      ema9,
      ema21,
      macd,
      bollinger: bands,
      adx: adxData ? adxData.adx : null,
      plusDI: adxData ? adxData.plusDI : null,
      minusDI: adxData ? adxData.minusDI : null,
      trendStrength,
      reasons,
      close: price,
      timestamp: last.time || last.timestamp || new Date().toISOString()
    };
  }

  global.NovaEngine = { analyse: analyse };
})(window);

