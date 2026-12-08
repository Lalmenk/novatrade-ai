/* NovaTrade AI v0.1 - transparent technical scoring, not a trained AI model. */
(function(global){
  function ema(values,period){const k=2/(period+1);let e=values[0];for(let i=1;i<values.length;i++)e=values[i]*k+e*(1-k);return e}
  function rsi(values,period=14){if(values.length<=period)return null;let gains=0,losses=0;for(let i=values.length-period;i<values.length;i++){const d=values[i]-values[i-1];if(d>0)gains+=d;else losses-=d}if(losses===0)return 100;const rs=(gains/period)/(losses/period);return 100-100/(1+rs)}
  function analyse(candles){
    if(!Array.isArray(candles)||candles.length<30)throw new Error('At least 30 valid candles are required.');
    const closes=candles.map(c=>Number(c.close));if(closes.some(x=>!Number.isFinite(x)))throw new Error('Invalid close values in candle data.');
    const e9=ema(closes.slice(-60),9),e21=ema(closes.slice(-80),21),rv=rsi(closes,14);
    const fast=ema(closes.slice(-60),12),slow=ema(closes.slice(-60),26),macd=fast-slow;
    const last=candles[candles.length-1],body=Number(last.close)-Number(last.open);
    let up=0,down=0;const reasons=[];
    if(e9>e21){up++;reasons.push('EMA 9 is above EMA 21')}else if(e9<e21){down++;reasons.push('EMA 9 is below EMA 21')}
    if(macd>0){up++;reasons.push('MACD momentum is positive')}else if(macd<0){down++;reasons.push('MACD momentum is negative')}
    if(rv!==null){if(rv>=52&&rv<70){up++;reasons.push('RSI supports upward momentum')}else if(rv<=48&&rv>30){down++;reasons.push('RSI supports downward momentum')}else reasons.push('RSI is neutral or near an extreme')}
    if(body>0){up++;reasons.push('Latest candle closed bullish')}else if(body<0){down++;reasons.push('Latest candle closed bearish')}
    const total=4,lead=Math.max(up,down),score=Math.round(lead/total*100),gap=Math.abs(up-down);
    let direction='WAIT';if(gap>=2&&score>=75)direction=up>down?'UP':'DOWN';
    return {direction,score,up,down,rsi:rv,ema9:e9,ema21:e21,macd,reasons,close:Number(last.close),timestamp:last.time||new Date().toISOString()};
  }
  global.NovaEngine={analyse};
})(window);
