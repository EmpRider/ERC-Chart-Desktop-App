import {
  defineIndicator,
  input,
  plot,
  signal,
  ta,
} from "@erc-chart/indicator-sdk";

export default defineIndicator({
  id: "erc.indicator.tsra-rsi.main",
  name: "TSRA RSI Trend Filter",
  description: "RSI trend entries gated by ADX trend strength.",
  placement: "pane",
});

const rsiPeriod = input.int(14, { title: "RSI period", min: 1, max: 500 });
const adxPeriod = input.int(14, { title: "ADX period", min: 1, max: 500 });
const adxThreshold = input.float(25, { title: "ADX trend threshold", min: 0 });
const oversold = input.float(30, { title: "Oversold level", min: 0, max: 100 });
const overbought = input.float(70, {
  title: "Overbought level",
  min: 0,
  max: 100,
});
const upColor = input.color("#089981", {
  title: "Up color",
  effect: "presentation",
});
const downColor = input.color("#F23645", {
  title: "Down color",
  effect: "presentation",
});

const rsi = ta.rsi(close, rsiPeriod);
const adx = ta.dmi(adxPeriod).adx;
const trending = adx > adxThreshold;
const crossedUpOversold = ta.crossover(rsi, oversold);
const crossedDownOverbought = ta.crossunder(rsi, overbought);

plot.line(rsi, { title: "RSI", color: "#2962ff", width: 2 });
plot.hline(oversold, { title: "Oversold" });
plot.hline(overbought, { title: "Overbought" });

plot.shape(crossedUpOversold && trending ? low : null, {
  title: "Long",
  direction: "up",
  color: upColor,
});
plot.shape(crossedDownOverbought && trending ? high : null, {
  title: "Short",
  direction: "down",
  color: downColor,
});
signal(crossedUpOversold && trending, "long");
signal(crossedDownOverbought && trending, "short");
