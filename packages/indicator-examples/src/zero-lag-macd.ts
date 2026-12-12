import {
  defineIndicator,
  input,
  plot,
  signal,
  ta,
} from "@erc-chart/indicator-sdk";

export default defineIndicator({
  id: "erc.indicator.zero-lag-macd.main",
  name: "Zero-Lag MACD",
  description:
    "MACD built from zero-lag EMA pairs, with signal line and histogram.",
  placement: "overlay",
});

const fast = input.int(12, { title: "Fast EMA", min: 1, max: 500 });
const slow = input.int(26, { title: "Slow EMA", min: 1, max: 500 });
const signalPeriod = input.int(9, { title: "Signal EMA", min: 1, max: 500 });
const macdColor = input.color("#2962ff", {
  title: "MACD color",
  effect: "presentation",
});
const signalColor = input.color("#ff9800", {
  title: "Signal color",
  effect: "presentation",
});

const fastEma = ta.ema(close, fast);
const fastEmaSecond = ta.ema(fastEma, fast);
const zlFast = 2 * fastEma - fastEmaSecond;
const slowEma = ta.ema(close, slow);
const slowEmaSecond = ta.ema(slowEma, slow);
const zlSlow = 2 * slowEma - slowEmaSecond;
const macdLine = zlFast - zlSlow;
const signalLine = ta.ema(macdLine, signalPeriod);
const histogram = macdLine - signalLine;
const crossedUp = ta.crossover(macdLine, signalLine);
const crossedDown = ta.crossunder(macdLine, signalLine);

plot.line(macdLine, { title: "MACD", color: macdColor, width: 2 });
plot.line(signalLine, { title: "Signal", color: signalColor });
plot.histogram(histogram, { title: "Histogram" });
plot.shape(crossedUp ? low : null, {
  title: "Cross up",
  direction: "up",
  color: "#089981",
});
plot.shape(crossedDown ? high : null, {
  title: "Cross down",
  direction: "down",
  color: "#F23645",
});
signal(crossedUp, "long");
signal(crossedDown, "short");
