/**
 * Things a headline can be about. Each fits a 13-unit square centred on 0,0.
 * Amber and the accent are the figure, ink is a detail on it, ground is a hole through it.
 */
import { ACCENT, AMBER, GROUND, INK, type Pen } from "./pen.ts";

const T = Math.PI * 2;

export const THINGS = {
  goal: (p: Pen) => p.tone(AMBER).poly(0, -6, 6, 5.2, -6, 5.2),
  tablet: (p: Pen) => {
    p.tone(AMBER).rect(-4.6, -1.6, 9.2, 7.4).half(0, -1.5, 4.6, "n");
    p.tone(INK).rect(-2.6, -2, 5.2, 1.2).rect(-2.6, 0.5, 5.2, 1.2).rect(-2.6, 3, 5.2, 1.2);
  },
  heart: (p: Pen) => p.tone(AMBER).disc(-2.75, -2, 3.05).disc(2.75, -2, 3.05).poly(-5.45, -0.55, 0, -2, 5.45, -0.55, 0, 6),
  code: (p: Pen) => p.tone(AMBER).poly(-6.4, 0, -1.6, -5, -1.6, 5).poly(6.4, 0, 1.6, -5, 1.6, 5),
  proof: (p: Pen) => p.tone(AMBER).disc(0, -3.5, 2.4).disc(-3.7, 3.1, 2.4).disc(3.7, 3.1, 2.4),
  data: (p: Pen) => {
    p.tone(ACCENT).rect(-5.6, -5.6, 11.2, 3.1).rect(-5.6, -1.55, 11.2, 3.1).rect(-5.6, 2.5, 11.2, 3.1);
    p.tone(INK).rect(-4.5, -4.7, 1.3, 1.3).rect(-4.5, -0.65, 1.3, 1.3).rect(-4.5, 3.4, 1.3, 1.3);
  },
  check: (p: Pen) => {
    p.tone(AMBER).rect(-5.6, -5.6, 11.2, 11.2);
    p.tone(INK).line(2, -3.7, 0.2, -1, 2.9, 3.9, -3.2);
  },
  bio: (p: Pen) => {
    p.tone(ACCENT).ring(0, -2.9, 3.2, 1.7).ring(-2.9, 2.2, 3.2, 1.7).ring(2.9, 2.2, 3.2, 1.7);
    p.tone(INK).disc(0, 0.5, 1.7);
  },
  bomb: (p: Pen) => {
    p.tone(AMBER).disc(-0.9, 1.4, 4.7).at(2.7, -3, 1, () => p.rect(-1.5, -1.4, 3, 2.8), 40);
    p.tone(AMBER).line(1.2, 3.4, -4, 5.8, -6.2);
  },
  lock: (p: Pen) => {
    p.tone(AMBER).ring(0, -1.7, 3.9, 1.7, Math.PI, T).rect(-4.8, -1.8, 9.6, 7.6);
    p.tone(INK).disc(0, 1.3, 1.4).rect(-0.65, 1.3, 1.3, 2.9);
  },
  key: (p: Pen) => p.tone(AMBER).ring(-3, -0.4, 3.2, 1.8).rect(-0.4, -1.3, 6.6, 1.8).rect(2.6, 0, 1.4, 3).rect(4.8, 0, 1.4, 2.3),
  door: (p: Pen) => {
    p.tone(ACCENT).rect(-4.8, -6, 9.6, 12);
    p.tone(INK).rect(-3.4, -4.6, 6.8, 10.6);
    p.tone(AMBER).poly(-3.4, -4.6, 1.2, -3, 1.2, 6, -3.4, 6);
    p.tone(INK).disc(0, 1.4, 0.7);
  },
  steps: (p: Pen) => {
    p.tone(AMBER).rect(-6, 2.2, 3.6, 3.6).rect(-1.8, -1.8, 3.6, 3.6).rect(2.4, -5.8, 3.6, 3.6);
    p.tone(INK).line(0.9, -4.2, 4, 0, 0, 4.2, -4);
  },
  letter: (p: Pen) => p.tone(AMBER).poly(-1.5, -6, 1.5, -6, 5.8, 6, 2.9, 6, 0, -2, -2.9, 6, -5.8, 6).rect(-3, 1.6, 6, 1.9),
  picture: (p: Pen) => {
    p.tone(ACCENT).rect(-6, -5.2, 12, 10.4);
    p.tone(INK).rect(-4.7, -3.9, 9.4, 7.8);
    p.tone(AMBER).disc(2.4, -1.5, 1.5).poly(-4.7, 3.9, -1.3, -1.6, 2.2, 3.9);
  },
  sound: (p: Pen) =>
    p.tone(AMBER).rect(-6, -1.4, 1.7, 2.8).rect(-3.4, -3.6, 1.7, 7.2).rect(-0.85, -6, 1.7, 12).rect(1.7, -3, 1.7, 6).rect(4.3, -4.6, 1.7, 9.2),
  globe: (p: Pen) => {
    p.tone(ACCENT).disc(0, 0, 6);
    p.tone(INK).rect(-6, -0.5, 12, 1).rect(-0.5, -6, 1, 12);
    p.c.save(); p.c.scale(0.5, 1); p.ring(0, 0, 6, 1.4); p.c.restore();
  },
  lens: (p: Pen) => p.tone(AMBER).ring(-1.2, -1.2, 4.8, 1.8).line(2.4, 1.9, 1.9, 5.9, 5.9),
  envelope: (p: Pen) => {
    p.tone(AMBER).rect(-6, -4.3, 12, 8.6);
    p.tone(INK).line(1.3, -6, -3.8, 0, 1.2, 6, -3.8);
  },
  syringe: (p: Pen) =>
    p.at(0, 0, 1, () => {
      p.tone(ACCENT).rect(-1.8, -3.6, 3.6, 6.6);
      p.tone(INK).rect(-1.8, -1.6, 1.9, 0.8).rect(-1.8, 0.2, 1.9, 0.8);
      p.tone(AMBER).rect(-0.45, 3, 0.9, 4).rect(-0.7, -6, 1.4, 2.4).rect(-2.6, -6.6, 5.2, 1.2);
    }, 45),
  hammer: (p: Pen) => p.at(0, 0, 1, () => p.tone(AMBER).rect(-5, -5.8, 8, 3.6).poly(3, -5.8, 6, -3.2, 3, -2.2).rect(-1.4, -2.2, 2.2, 8.4), 28),
  coin: (p: Pen) => {
    p.tone(AMBER).disc(0, 0, 5.8);
    p.tone(INK).ring(0, 0, 4.4, 1).rect(-0.8, -2.4, 1.6, 4.8);
  },
  scales: (p: Pen) =>
    p.tone(AMBER).rect(-0.7, -5.8, 1.4, 10.6).rect(-5.6, -4.7, 11.2, 1.3).rect(-2.9, 4.6, 5.8, 1.4)
      .poly(-4.4, -4, -2.4, 0.4, -6.4, 0.4).poly(4.4, -4, 6.4, 0.4, 2.4, 0.4).half(-4.4, 0.3, 2.3, "s").half(4.4, 0.3, 2.3, "s"),
  temple: (p: Pen) =>
    p.tone(AMBER).poly(0, -6.2, 6.2, -2.2, -6.2, -2.2).rect(-5.2, -1.4, 2, 5.2).rect(-1, -1.4, 2, 5.2).rect(3.2, -1.4, 2, 5.2).rect(-6.2, 4.4, 12.4, 1.6),
  cross: (p: Pen) => p.tone(AMBER).rect(-2, -5.8, 4, 11.6).rect(-5.8, -2, 11.6, 4),
  book: (p: Pen) => {
    p.tone(AMBER).poly(-6.2, -4.6, -0.5, -3, -0.5, 5.4, -6.2, 3.8).poly(6.2, -4.6, 0.5, -3, 0.5, 5.4, 6.2, 3.8);
    p.tone(INK).line(0.8, -5, -1.7, -1.7, -0.8).line(0.8, -5, 0.7, -1.7, 1.6).line(0.8, 5, -1.7, 1.7, -0.8).line(0.8, 5, 0.7, 1.7, 1.6);
  },
  page: (p: Pen) => {
    p.tone(ACCENT).poly(-4.7, -6, 1.7, -6, 4.7, -3, 4.7, 6, -4.7, 6);
    p.tone(INK).rect(-2.9, -3.4, 4, 1.1).rect(-2.9, -0.9, 5.8, 1.1).rect(-2.9, 1.6, 5.8, 1.1).rect(-2.9, 4.1, 3.4, 0.9);
  },
  route: (p: Pen) => {
    p.tone(AMBER).line(1.6, -4.2, 4.2, -4.2, 0, 4.2, 0, 4.2, -4.2).disc(-4.2, 4, 2);
    p.poly(4.2, -6.6, 7, -2.6, 1.4, -2.6);
  },
  pawn: (p: Pen) => p.tone(AMBER).disc(0, -3.3, 2.7).poly(-1.6, -1.6, 1.6, -1.6, 3.4, 4.2, -3.4, 4.2).rect(-4.6, 4, 9.2, 2),
  ballot: (p: Pen) => {
    p.tone(ACCENT).rect(-2.5, -6.2, 5, 6);
    p.tone(AMBER).rect(-5.6, -0.9, 11.2, 6.9);
    p.tone(INK).rect(-3.4, -0.9, 6.8, 1.2);
  },
  clock: (p: Pen) => {
    p.tone(AMBER).disc(0, 0, 5.9);
    p.tone(INK).line(1.5, 0, 0.6, 0, -4.2).line(1.5, -0.5, 0, 3.2, 1.9);
  },
  pause: (p: Pen) => p.tone(AMBER).rect(-4.8, -5.6, 3.6, 11.2).rect(1.2, -5.6, 3.6, 11.2),
  power: (p: Pen) => p.tone(AMBER).ring(0, 0.6, 5.4, 1.9, -Math.PI * 0.3, Math.PI * 1.3).rect(-0.95, -6, 1.9, 6.2),
  net: (p: Pen) => {
    p.tone(ACCENT).line(1, -4.3, -4.3, 4.3, 4.3).line(1, 4.3, -4.3, -4.3, 4.3).line(1, -4.3, -4.3, 4.3, -4.3).line(1, -4.3, 4.3, 4.3, 4.3);
    p.disc(-4.3, -4.3, 1.8).disc(4.3, -4.3, 1.8).disc(-4.3, 4.3, 1.8).disc(4.3, 4.3, 1.8);
    p.tone(AMBER).disc(0, 0, 2.4);
  },
  ruler: (p: Pen) => {
    p.tone(AMBER).rect(-6.2, -2.6, 12.4, 5.2);
    p.tone(INK);
    for (let i = 0; i < 5; i++) p.rect(-4.7 + i * 2.2, -2.6, 0.8, i % 2 ? 1.8 : 2.8);
  },
  spread: (p: Pen) => {
    p.tone(ACCENT);
    for (let i = 0; i < 6; i++) {
      const a = (i * T) / 6 - 0.5;
      p.line(0.9, 0, 0, Math.cos(a) * 4.6, Math.sin(a) * 4.6).disc(Math.cos(a) * 4.7, Math.sin(a) * 4.7, 1.35);
    }
    p.tone(AMBER).disc(0, 0, 2.3);
  },
  hazard: (p: Pen) => {
    p.tone(AMBER).poly(0, -6.2, 6.6, 5.4, -6.6, 5.4);
    p.tone(INK).rect(-0.85, -2.4, 1.7, 4.2).rect(-0.85, 2.7, 1.7, 1.6);
  },
  blast: (p: Pen) => {
    p.tone(ACCENT);
    const xy: number[] = [];
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 2.9 : 6.4;
      xy.push(Math.cos((i * T) / 16) * r, Math.sin((i * T) / 16) * r);
    }
    p.poly(...xy).tone(INK).disc(0, 0, 1.5);
  },
  bridge: (p: Pen) => {
    p.tone(AMBER).rect(-6.2, -2.6, 12.4, 1.8).rect(-6.2, -0.8, 1.6, 5.6).rect(4.6, -0.8, 1.6, 5.6);
    p.ring(0, 4.8, 5.4, 1.5, Math.PI, T);
  },
  stairs: (p: Pen) => p.tone(AMBER).rect(-6, 3, 3, 3).rect(-3, 0, 3, 6).rect(0, -3, 3, 9).rect(3, -6, 3, 12),
  mask: (p: Pen) => {
    p.tone(ACCENT).rect(-5, -5.6, 10, 6.4).half(0, 0.8, 5, "s");
    p.tone(INK).rect(-3.4, -3, 2.4, 1.6).rect(1, -3, 2.4, 1.6).half(0, 1, 2.3, "s");
  },
  hook: (p: Pen) => {
    p.tone(AMBER).rect(0.9, -4.6, 1.7, 6.8).ring(1.75, -5, 1.6, 1).ring(-1.1, 2.1, 3.7, 1.7, 0, Math.PI);
    p.poly(-4.8, 2.4, -3.1, 2.4, -3.95, -1.3);
  },
  hands: (p: Pen) => {
    p.tone(AMBER).poly(-6.4, -3.4, 1.4, -3.4, 1.4, 1.4, -1.4, 1.4, -1.4, -0.2, -6.4, -0.2);
    p.tone(ACCENT).poly(6.4, 3.8, -1.4, 3.8, -1.4, 2.2, 2.2, 2.2, 2.2, 0.6, 6.4, 0.6);
  },
  mirror: (p: Pen) => {
    p.tone(AMBER).disc(0, -1.6, 4.7).rect(-1, 2.6, 2, 3.8);
    p.tone(ACCENT).disc(0, -1.6, 3.2);
    p.tone(INK).line(0.8, -1.6, -1.2, 0.8, -3.6);
  },
  die: (p: Pen) => {
    p.tone(AMBER).rect(-5.3, -5.3, 10.6, 10.6);
    p.tone(INK).disc(-2.7, -2.7, 1.2).disc(2.7, -2.7, 1.2).disc(0, 0, 1.2).disc(-2.7, 2.7, 1.2).disc(2.7, 2.7, 1.2);
  },
  compass: (p: Pen) => {
    p.tone(AMBER).ring(0, 0, 6, 1.4);
    p.at(0, 0, 1, () => { p.tone(ACCENT).poly(0, -4.6, 1.7, 0, -1.7, 0).tone(AMBER).poly(0, 4.6, 1.7, 0, -1.7, 0); }, 34);
  },
  eye: (p: Pen) => {
    p.tone(AMBER).almond(0, 0, 13, 8.4);
    p.tone(INK).disc(0, 0, 2.7);
    p.tone(AMBER).disc(0.9, -0.9, 0.8);
  },
  horn: (p: Pen) => p.tone(AMBER).poly(-6, -1.8, -1.6, -1.8, 4.6, -5.6, 4.6, 5.6, -1.6, 1.8, -6, 1.8).rect(-4.6, 1.8, 2.4, 3.8).rect(5.2, -1.2, 1.2, 2.4),
  scissors: (p: Pen) =>
    p.tone(AMBER).ring(-3.2, 3.8, 2.5, 1.3).ring(3.2, 3.8, 2.5, 1.3).line(1.6, -2, 2.2, 3.2, -6).line(1.6, 2, 2.2, -3.2, -6),
  puzzle: (p: Pen) => {
    p.tone(AMBER).rect(-5.2, -3.6, 8.8, 9).disc(-0.8, -4.2, 1.9).disc(4.2, 0.8, 1.9);
    p.tone(GROUND).disc(-0.8, 5.2, 1.7).disc(-5, 0.8, 1.7);
  },
  bug: (p: Pen) => {
    p.tone(AMBER).line(1.1, -5.6, -2.6, 5.6, 3.8).line(1.1, 5.6, -2.6, -5.6, 3.8).line(1.1, -6, 0.8, 6, 0.8);
    p.tone(ACCENT).disc(0, 1.2, 3.7).half(0, -2.4, 2.1, "n");
    p.tone(INK).rect(-0.5, -2.2, 1, 7);
  },
  bulb: (p: Pen) => {
    p.tone(AMBER).disc(0, -1.9, 4.3).rect(-2, 1.4, 4, 1.6).rect(-2, 3.6, 4, 1.1).rect(-1.2, 5.2, 2.4, 1);
  },
  flask: (p: Pen) => {
    p.tone(AMBER).poly(-1.7, -5.4, 1.7, -5.4, 1.7, -2, 5.6, 6, -5.6, 6, -1.7, -2).rect(-2.7, -6.3, 5.4, 1.4);
    p.tone(INK).poly(-2.6, 1.6, 2.6, 1.6, 4.1, 4.9, -4.1, 4.9);
  },
  tower: (p: Pen) => {
    p.tone(ACCENT).rect(-4.7, -6, 9.4, 12);
    p.tone(INK);
    for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) p.rect(-3.3 + q * 2.5, -4.4 + r * 2.6, 1.6, 1.5);
    p.rect(-1, 3.6, 2, 2.4);
  },
  chip: (p: Pen) => {
    p.tone(AMBER);
    for (let i = 0; i < 3; i++) p.rect(-3.1 + i * 2.6, -6, 1.1, 12).rect(-6, -3.1 + i * 2.6, 12, 1.1);
    p.tone(INK).rect(-4, -4, 8, 8).tone(AMBER).rect(-1.6, -1.6, 3.2, 3.2);
  },
  weights: (p: Pen) => p.tone(AMBER).rect(-3, -0.9, 6, 1.8).rect(-4.4, -4.2, 2, 8.4).rect(2.4, -4.2, 2, 8.4).rect(-6.2, -2.7, 1.4, 5.4).rect(4.8, -2.7, 1.4, 5.4),
  tree: (p: Pen) => {
    p.tone(AMBER).line(1.1, 0, -4.2, 0, 0, -4.2, 0, -4.2, 4).line(1.1, 0, 0, 4.2, 0, 4.2, 4).line(1.1, 0, 0, 0, 4);
    p.rect(-1.7, -6, 3.4, 3.2).disc(-4.2, 4.4, 1.7).disc(0, 4.4, 1.7).disc(4.2, 4.4, 1.7);
  },
  crown: (p: Pen) => p.tone(AMBER).poly(-6, 4.8, -6, -3.6, -2.9, 0.4, 0, -5.4, 2.9, 0.4, 6, -3.6, 6, 4.8),
  hourglass: (p: Pen) => p.tone(AMBER).rect(-5, -6.2, 10, 1.5).rect(-5, 4.7, 10, 1.5).poly(-3.9, -4.7, 3.9, -4.7, 0, 0.4).poly(-3.9, 4.7, 3.9, 4.7, 0, -0.4),
  fork: (p: Pen) => {
    p.tone(AMBER).line(1.9, 0, 6, 0, 1, -3.8, -2.6).line(1.9, 0, 1, 3.8, -2.6);
    p.poly(-6.2, -5.6, -1.6, -5, -5.4, -0.8).poly(6.2, -5.6, 1.6, -5, 5.4, -0.8);
  },
  loop: (p: Pen) => p.tone(AMBER).ring(0, 0, 5.3, 1.9, -Math.PI * 0.25, Math.PI * 1.35).poly(0.4, -7, 5.4, -3.9, 0.2, -1.3),
  thumb: (p: Pen) => {
    p.tone(ACCENT).rect(-6, -0.8, 2.8, 6.4);
    p.tone(AMBER).rect(-2.5, -0.8, 8, 6.4).poly(-2.5, -0.8, 0.2, -6.4, 2.8, -5.2, 1.8, -0.8);
    p.tone(INK).rect(2.4, 1.1, 3.1, 0.7).rect(2.4, 3.1, 3.1, 0.7);
  },
  talk: (p: Pen) => {
    p.tone(ACCENT).rect(-1.6, -1.6, 7.8, 5.2).poly(2.6, 3.4, 5.6, 3.4, 5.6, 6.4);
    p.tone(GROUND).rect(-7, -6.4, 10.2, 7.4).tone(AMBER).rect(-6.2, -5.6, 8.6, 5.8).poly(-5.2, 0, -2, 0, -5.2, 3.2);
  },
  question: (p: Pen) => {
    p.tone(AMBER).ring(0, -2.6, 3.9, 2.1, -Math.PI, Math.PI * 0.5).rect(-1.05, 0.2, 2.1, 2.4).rect(-1.15, 4, 2.3, 2.3);
  },
  flag: (p: Pen) => p.tone(AMBER).rect(-4.6, -6.2, 1.7, 12.4).poly(-2.9, -6.2, 5.8, -3.2, -2.9, 0),
  gauge: (p: Pen) => {
    p.tone(AMBER).half(0, 3, 6.2, "n");
    p.tone(INK).half(0, 3, 1.7, "n").line(1.4, 0, 2.6, 3.4, -1.6);
  },
  list: (p: Pen) => {
    p.tone(AMBER);
    for (let i = 0; i < 3; i++) p.rect(-6, -5.5 + i * 4.1, 2.8, 2.8).rect(-1.9, -5 + i * 4.1, 7.9, 1.8);
  },
  sprout: (p: Pen) => p.tone(AMBER).rect(-0.8, -1, 1.6, 7).half(-0.8, -1, 3.2, "w").half(0.8, -3, 3.2, "e").rect(-4.6, 5, 9.2, 1.2),
  drop: (p: Pen) => p.tone(AMBER).disc(0, 1.9, 4).poly(0, -6.2, 3.55, 0.1, -3.55, 0.1),
  wall: (p: Pen) => {
    p.tone(ACCENT).rect(-6, -5.4, 5.4, 3.2).rect(0.2, -5.4, 5.8, 3.2).rect(-6, -1.6, 2.4, 3.2).rect(-2.8, -1.6, 5.6, 3.2).rect(3.6, -1.6, 2.4, 3.2);
    p.rect(-6, 2.2, 5.4, 3.2).rect(0.2, 2.2, 5.8, 3.2);
  },
  arrow: (p: Pen) => p.tone(AMBER).rect(-6, -1.4, 7, 2.8).poly(0.6, -4.8, 6.4, 0, 0.6, 4.8),
  bars: (p: Pen) => {
    p.tone(ACCENT).rect(-6, 1.4, 3.2, 4.6).rect(2.8, -1.8, 3.2, 7.8);
    p.tone(AMBER).rect(-1.6, -6, 3.2, 12);
  },
  crate: (p: Pen) => {
    p.tone(ACCENT).rect(-5.6, -1.2, 11.2, 7.2).poly(-5.6, -1.2, -2.6, -1.2, -5, -5.6, -7, -4.4).poly(5.6, -1.2, 2.6, -1.2, 5, -5.6, 7, -4.4);
    p.tone(INK).rect(-2.2, 1.4, 4.4, 1.3);
  },
  meter: (p: Pen) => {
    p.tone(AMBER).rect(-1.7, -6.2, 3.4, 9).disc(0, 3.3, 2.9);
    p.tone(INK).rect(-0.6, -1.8, 1.2, 5).disc(0, 3.3, 1.5);
  },
  plug: (p: Pen) => p.tone(AMBER).rect(-3, -6.2, 1.6, 3.6).rect(1.4, -6.2, 1.6, 3.6).rect(-4.4, -2.8, 8.8, 3.4).half(0, 0.5, 4.4, "s").rect(-0.8, 4.4, 1.6, 2),
  seal: (p: Pen) => {
    p.tone(ACCENT).poly(-3.4, 1, -0.4, 2.4, -2.4, 6.6, -5, 4.6).poly(3.4, 1, 0.4, 2.4, 2.4, 6.6, 5, 4.6);
    p.tone(AMBER).disc(0, -1.6, 4.4);
    p.tone(INK).line(1.4, -2, -1.6, -0.5, 0, 2.2, -3.2);
  },

  // the two parties, in many moods
  ai: (p: Pen) => p.tone(AMBER).rect(-5.6, -5.6, 11.2, 11.2).tone(INK).disc(-2.5, -1.2, 1.5).disc(2.5, -1.2, 1.5).rect(-2.4, 2.4, 4.8, 1),
  aiGlad: (p: Pen) => p.tone(AMBER).rect(-5.6, -5.6, 11.2, 11.2).tone(INK).disc(-2.6, -1.6, 1.4).disc(2.6, -1.6, 1.4).half(0, 1.2, 3, "s"),
  aiSly: (p: Pen) => p.tone(AMBER).rect(-5.6, -5.6, 11.2, 11.2).tone(INK).half(-2.1, -1.8, 1.9, "s").half(3.1, -1.8, 1.9, "s").path("M-2.6 3.2C-.6 3.8 1.8 3.4 3.4 1.8", 1),
  aiSad: (p: Pen) => p.tone(AMBER).rect(-5.6, -5.6, 11.2, 11.2).tone(INK).disc(-2.6, -0.6, 1.3).disc(2.6, -0.6, 1.3).path("M-2.6 4C-1.4 2 1.4 2 2.6 4", 1).path("M-4 -2.8L-1.6 -3.8M4 -2.8L1.6 -3.8", 0.8),
  aiShut: (p: Pen) => p.tone(AMBER).rect(-5.6, -5.6, 11.2, 11.2).tone(INK).path("M-4.2 -1.4C-3.2 -.2 -1.8 -.2 -.9 -1.4M.9 -1.4C1.8 -.2 3.2 -.2 4.2 -1.4", 0.9).rect(-1.4, 2.6, 2.8, 0.9),
  aiShock: (p: Pen) => p.tone(AMBER).rect(-5.6, -5.6, 11.2, 11.2).tone(INK).disc(-2.6, -1.4, 2).disc(2.6, -1.4, 2).tone(AMBER).disc(-2.6, -1.4, 0.8).disc(2.6, -1.4, 0.8).tone(INK).disc(0, 3.2, 1.3),
  aiWink: (p: Pen) => p.tone(AMBER).rect(-5.6, -5.6, 11.2, 11.2).tone(INK).disc(-2.5, -1.3, 1.5).path("M1 -1.2H4.4", 1).path("M-2.4 2.2C-.8 3.8 1.4 3.6 2.8 2", 1),
  one: (p: Pen) => p.tone(AMBER).disc(0, 0, 6).tone(INK).within(-6, -6, 12, 3.4, () => p.disc(0, 0, 6)).disc(-2.1, 0.4, 0.95).disc(2.1, 0.4, 0.95).path("M-1.8 3C-.8 3.8 .8 3.8 1.8 3", 0.8),
  bun: (p: Pen) => p.tone(AMBER).disc(0, 0.6, 5.5).disc(0, -5, 2).tone(INK).disc(0, -5.1, 2).within(-6, -5, 12, 3.2, () => p.disc(0, 0.6, 5.5)).disc(-2, 1, 0.9).disc(2, 1, 0.9).rect(-1.3, 3.4, 2.6, 0.8),
  long: (p: Pen) => p.tone(AMBER).path("M-6 6V0A6 6 0 0 1 6 0V6Z").tone(INK).path("M-6 6V0A6 6 0 0 1 6 0V6H4.4V-.4L2 -2.6H-4.4V6Z").disc(-1.7, 0.7, 0.9).disc(1.9, 0.7, 0.9).half(0.1, 2.8, 1.4, "s"),
  bald: (p: Pen) => p.tone(AMBER).disc(0, 0, 5.8).round(-7, -0.6, 2, 2.6, 0.9).round(5, -0.6, 2, 2.6, 0.9).tone(INK).ring(-2.1, -0.2, 1.8, 0.6).ring(2.1, -0.2, 1.8, 0.6).rect(-0.4, -0.5, 0.8, 0.6).path("M-2 3.2H2", 0.8),
  crowd: (p: Pen) => { p.tone(AMBER); for (const [x, y] of [[-4.1, -2.2], [0, -4], [4.1, -2.2]] as const) p.disc(x, y, 1.9); return p.path("M-6.8 5V2.8A2.7 2.7 0 0 1 -1.5 2.8V5ZM-2.9 6V.8A2.9 2.9 0 0 1 2.9 .8V6ZM1.5 5V2.8A2.7 2.7 0 0 1 6.8 2.8V5Z"); },

  // hands, senses, bodies
  finger: (p: Pen) => p.tone(AMBER).round(-6.4, -1.4, 6.8, 6.8, 1.8).round(-2, -1.6, 8.6, 2.1, 1.05).round(-3.6, -3.6, 5, 2.4, 1.1).tone(INK).rect(-1.4, 1.2, 2.2, 0.55).rect(-1.4, 2.9, 2.2, 0.55),
  fist: (p: Pen) => p.tone(AMBER).round(-5, -5.4, 10, 7.6, 1.9).path("M-3.4 1H3.6L3 6.4H-2.8Z").tone(INK).rect(-2.7, -5.4, 0.55, 3.6).rect(-0.3, -5.4, 0.55, 3.6).rect(2.1, -5.4, 0.55, 3.6).path("M-4.6 -1.6H2.4V.2", 0.55),
  stop: (p: Pen) => { p.tone(AMBER).round(-3.9, -0.8, 7.4, 7, 2.2); [-4.4, -6.2, -6.5, -5.2].forEach((y, i) => p.round(-3.9 + i * 1.9, y, 1.65, 7, 0.82)); return p.at(4, 2.6, 1, () => p.round(-0.9, -4, 1.8, 6, 0.9), 40); },
  ear: (p: Pen) => p.tone(AMBER).path("M-2.4 6.2C-3.8 4.6 -2.6 2.8 -4 .4C-5.8 -3.2 -2.6 -6.6 .8 -6.4C4.6 -6.2 5.8 -2.6 4.4 .2C3.4 2.2 2.2 2.6 1.6 4.4C1 6.6 -1 7.4 -2.4 6.2Z").tone(INK).path("M-1.8 -1.4C-2 -3.8 1.8 -4.6 2.3 -2C2.6 -.4 .2 0 .2 1.6C.2 2.8 -.8 3.2 -1.4 2.6", 0.9),
  lips: (p: Pen) => p.tone(AMBER).path("M-6.6 0C-4.4 -3.8 -1.8 -4.2 0 -2.4C1.8 -4.2 4.4 -3.8 6.6 0C4.4 4 1.8 4.8 0 4.8C-1.8 4.8 -4.4 4 -6.6 0Z").tone(INK).path("M-6 0C-2 1.8 2 1.8 6 0", 0.9),
  brain: (p: Pen) => { p.tone(AMBER); for (const s of [-1, 1]) p.disc(s * 2.4, -3, 2.9).disc(s * 3.8, 0.4, 2.7).disc(s * 2.3, 3.2, 2.6); p.rect(-2.4, -4, 4.8, 8); return p.tone(INK).path("M0 -5.8V5.8", 0.6).path("M-3.4 -3.4C-2 -3.4 -1.8 -1.6 -3 -1.2M-5.4 1C-3.8 .4 -2.6 1.6 -3 2.8M3.4 -3.4C2 -3.4 1.8 -1.6 3 -1.2M5.4 1C3.8 .4 2.6 1.6 3 2.8", 0.6); },
  skull: (p: Pen) => p.tone(AMBER).disc(0, -1.6, 5.4).round(-3, 2, 6, 4.4, 0.8).tone(INK).disc(-2.2, -1, 1.6).disc(2.2, -1, 1.6).poly(0, 0.9, 0.9, 2.4, -0.9, 2.4).rect(-1.2, 4.2, 0.5, 2.2).rect(0.7, 4.2, 0.5, 2.2),
  foot: (p: Pen) => { p.tone(AMBER).path("M-1.6 6.4C-3.6 6 -2.6 3.4 -3 1C-3.4 -1.6 -3 -3 -.6 -3C2.2 -3 3.4 -1.2 2.6 1.2C2 3.2 1 6.8 -1.6 6.4Z").disc(-2.4, -5, 1.3); [[0, -5.4], [1.9, -4.9], [3.3, -3.7], [4.2, -2.2]].forEach(([x, y], i) => p.disc(x!, y!, 0.95 - i * 0.08)); return p; },
  print: (p: Pen) => { p.c.save(); p.c.scale(0.82, 1.06); p.tone(AMBER).ring(0, 0, 6.2, 0.95, Math.PI * 0.8, Math.PI * 2.3).ring(0, 0.2, 4.6, 0.95, Math.PI * 0.72, Math.PI * 2.05).ring(0, 0.4, 3, 0.95, Math.PI * 0.6, Math.PI * 2.4).ring(0, 0.4, 1.4, 0.95).path("M-4 4C-2 6 0 6.2 2.4 5.8M4 1C4 3 3.4 4 2 4.6", 0.9); p.c.restore(); return p; },
  bone: (p: Pen) => p.at(0, 0, 1, () => { p.tone(AMBER).rect(-3.8, -1.3, 7.6, 2.6); for (const s of [-1, 1]) p.disc(s * 4.6, -1.5, 1.9).disc(s * 4.6, 1.5, 1.9); }, -32),
  paw: (p: Pen) => p.tone(AMBER).path("M0 .2C2.8 .2 4.6 2.8 4 4.6C3.4 6.2 1.4 5.4 0 5.4C-1.4 5.4 -3.4 6.2 -4 4.6C-4.6 2.8 -2.8 .2 0 .2Z").oval(-4.6, -1, 1.35, 1.9, -18).oval(-1.8, -3.9, 1.45, 2.1, -6).oval(1.8, -3.9, 1.45, 2.1, 6).oval(4.6, -1, 1.35, 1.9, 18),

  // tools and trades
  pencil: (p: Pen) => p.at(0, 0, 1, () => p.tone(AMBER).rect(-1.7, -6.8, 3.4, 9.6).poly(-1.7, 2.8, 1.7, 2.8, 0, 7).tone(INK).rect(-1.7, -5, 3.4, 0.8).poly(-0.7, 5.3, 0.7, 5.3, 0, 7), 42),
  gavel: (p: Pen) => p.tone(AMBER).at(-0.4, -1.6, 1, () => { p.rect(-3.9, -3.4, 7.8, 4.6).round(-5, -3.9, 1.5, 5.6, 0.6).round(3.5, -3.9, 1.5, 5.6, 0.6).round(-0.75, 0.6, 1.5, 7.6, 0.7); }, -42).round(-6.4, 4.6, 7.6, 1.8, 0.6),
  sword: (p: Pen) => p.at(0, 0, 1, () => p.tone(AMBER).path("M0 -7.6L1.3 -5.6V2.4H-1.3V-5.6Z").round(-3.6, 2.4, 7.2, 1.4, 0.6).rect(-0.75, 3.8, 1.5, 2.4).disc(0, 6.8, 1.1).tone(INK).rect(-0.2, -5.2, 0.4, 7), 45),
  axe: (p: Pen) => p.at(0, 0, 1, () => p.tone(AMBER).round(-0.8, -6.6, 1.6, 13.6, 0.7).path("M.8 -6C3 -6.4 5 -7.2 6 -7.6C7 -4.4 7 -2.4 6 .6C5 0 3 -.8 .8 -1.2Z"), 30),
  wrench: (p: Pen) => p.at(0, 0, 1, () => p.tone(AMBER).round(-1.2, -3, 2.4, 9.8, 1.1).disc(0, -4.3, 3).tone(GROUND).rect(-1.1, -8, 2.2, 3.8), 40),
  saw: (p: Pen) => { p.tone(AMBER); const xy = [-6.8, -1.6, 3, -1.6, 3, 2.2]; for (let i = 0; i < 9; i++) xy.push(3 - i * 1.1 - 0.55, 3.6, 3 - (i + 1) * 1.1, 2.2); return p.poly(...xy).path("M3.2 -2.6H5.4C7 -2.6 7.2 -1 7 .6C6.8 2.4 5.8 3.4 3.2 3.2Z").tone(INK).disc(5, 0.4, 0.8); },
  cog: (p: Pen) => { p.tone(AMBER).disc(0, 0, 4.5); for (let i = 0; i < 8; i++) p.at(0, 0, 1, () => p.poly(-1.25, -4, -0.9, -6.2, 0.9, -6.2, 1.25, -4), i * 45); return p.tone(INK).disc(0, 0, 1.8); },
  anchor: (p: Pen) => p.tone(AMBER).ring(0, -5, 1.8, 0.9).rect(-0.75, -3.5, 1.5, 9.4).rect(-2.9, -2.6, 5.8, 1.4).ring(0, 0.6, 5.9, 1.5, Math.PI * 0.08, Math.PI * 0.92).poly(-7, 2.4, -4, 2.8, -6, -0.2).poly(7, 2.4, 4, 2.8, 6, -0.2),
  knot: (p: Pen) => p.tone(AMBER).path("M0 0C-2 -3.6 -6 -3.6 -6 0C-6 3.6 -2 3.6 0 0C2 -3.6 6 -3.6 6 0C6 3.6 2 3.6 0 0Z", 1.7),
  ladder: (p: Pen) => p.at(0, 0, 1, () => { p.tone(AMBER).rect(-3.6, -6.8, 1.3, 13.6).rect(2.3, -6.8, 1.3, 13.6); for (let i = 0; i < 5; i++) p.rect(-2.4, -5.4 + i * 2.6, 4.8, 1); }, 14),
  signal: (p: Pen) => p.tone(AMBER).round(-3.1, -6.8, 6.2, 12, 1.4).rect(-0.6, 5, 1.2, 2.2).tone(INK).disc(0, -4.4, 1.4).disc(0, -0.8, 1.4).disc(0, 2.8, 1.4),
  cone: (p: Pen) => p.tone(AMBER).path("M-1.1 -6.4H1.1L4.6 4.4H-4.6Z").round(-6.4, 4.8, 12.8, 1.7, 0.5).tone(INK).path("M-1.9 -3.8H1.9L2.7 -1.4H-2.7ZM-3.4 .8H3.4L4 2.8H-4Z"),
  fire: (p: Pen) => p.tone(AMBER).path("M.5 -7C1.4 -4.4 5 -2.4 5 1.6C5 4.6 2.6 6.6 0 6.6C-2.6 6.6 -5 4.6 -5 1.6C-5 -.4 -3.9 -1.8 -2.9 -3.2C-2.6 -1.8 -2 -1 -1.3 -.7C-1.7 -3.2 -.9 -5.5 .5 -7Z").tone(INK).path("M.2 .6C.8 2 2.4 2.4 2.4 4C2.4 5.4 1.2 6.2 0 6.2C-1.4 6.2 -2.4 5.2 -2.4 4C-2.4 2.6 -.8 2.2 .2 .6Z"),
  candle: (p: Pen) => p.tone(AMBER).rect(-1.8, -1.4, 3.6, 6.4).round(-4.6, 5, 9.2, 1.6, 0.7).path("M0 -7.4C1.6 -5.4 2 -4.4 2 -3.6A2 2 0 0 1 -2 -3.6C-2 -4.4 -1.6 -5.4 0 -7.4Z").tone(INK).rect(-1.8, 0.6, 1.4, 0.7),
  match: (p: Pen) => p.at(0, 0, 1, () => p.tone(AMBER).rect(-0.6, -2, 1.2, 9).path("M0 -8C2 -5.6 2.6 -4.4 2.6 -3A2.6 2.8 0 0 1 -2.6 -3C-2.6 -4.4 -2 -5.6 0 -8Z").tone(INK).oval(0, -2.6, 0.9, 1.5), 28),
  battery: (p: Pen) => p.tone(AMBER).round(-6.6, -3.6, 11.8, 7.2, 1).rect(5.5, -1.5, 1.3, 3).tone(INK).rect(-5.2, -2.2, 1.9, 4.4).rect(-2.6, -2.2, 1.9, 4.4),
  mast: (p: Pen) => p.tone(AMBER).path("M0 -2L-3 6.6M0 -2L3 6.6M-1.9 3.4H1.9M-1.1 .8H1.1", 0.9).disc(0, -3, 1.3).ring(0, -3, 3.6, 0.9, -0.9, 0.9).ring(0, -3, 3.6, 0.9, Math.PI - 0.9, Math.PI + 0.9).ring(0, -3, 5.8, 0.9, -0.8, 0.8).ring(0, -3, 5.8, 0.9, Math.PI - 0.8, Math.PI + 0.8),
  rocket: (p: Pen) => p.at(0, 0, 1, () => p.tone(AMBER).path("M0 -7.4C2.9 -4.8 3.2 -1.4 2.7 2.8H-2.7C-3.2 -1.4 -2.9 -4.8 0 -7.4Z").poly(-2.8, -0.4, -5, 3.2, -2.6, 2.6).poly(2.8, -0.4, 5, 3.2, 2.6, 2.6).path("M-1.8 3.4H1.8L0 7.4Z").tone(INK).disc(0, -2.4, 1.3), 38),
  plane: (p: Pen) => p.at(0, 0, 1, () => p.tone(AMBER).path("M0 -7.2C1 -7.2 1.2 -5.8 1.2 -4.6V-2L6.8 1.6V3.2L1.2 1.6V4.6L3 6V7.2L0 6.4L-3 7.2V6L-1.2 4.6V1.6L-6.8 3.2V1.6L-1.2 -2V-4.6C-1.2 -5.8 -1 -7.2 0 -7.2Z"), 45),
  car: (p: Pen) => p.tone(AMBER).round(-6.8, -0.8, 13.6, 4.2, 1.2).path("M-4.4 -.6L-2.8 -4.2H2.2L4.6 -.6Z").disc(-3.6, 3.6, 2).disc(3.6, 3.6, 2).tone(INK).path("M-2.8 -1L-2 -3.1H-.4V-1ZM.4 -1V-3.1H1.7L3 -1Z").disc(-3.6, 3.6, 0.8).disc(3.6, 3.6, 0.8),
  ship: (p: Pen) => p.tone(AMBER).path("M-6.8 2.4H6.8L4.8 6.2H-4.8Z").rect(-0.5, -7, 1, 9).path("M.9 -6.4C4 -4.4 5.4 -1.6 5.4 1.2H.9ZM-.9 -5C-3.2 -3 -4.4 -1 -4.6 1.2H-.9Z"),
  scope: (p: Pen) => p.tone(AMBER).at(0, -2.4, 1, () => { p.rect(-6.4, -1.5, 5.4, 3).rect(-1.2, -2.1, 4.6, 4.2).rect(3.2, -2.8, 3, 5.6); }, -24).path("M-.4 .2L-3.4 6.8M.2 .2L3.2 6.8M0 .2V6", 1),
  micro: (p: Pen) => p.tone(AMBER).at(-0.6, -2.6, 1, () => { p.rect(-1.4, -4.6, 2.8, 7).rect(-0.9, 2.4, 1.8, 1.3); }, -26).ring(-0.6, 0.6, 5.2, 1.3, -0.5, Math.PI * 0.5).round(-5, 5.2, 10, 1.6, 0.6).rect(-3.6, 2.4, 5, 1),
  pill: (p: Pen) => p.at(0, 0, 1, () => { p.tone(AMBER).round(-6.6, -2.8, 13.2, 5.6, 2.8); p.tone(INK).path("M.4 -1.8H3.8A1.8 1.8 0 0 1 3.8 1.8H.4Z"); }, -38),
  bandage: (p: Pen) => p.at(0, 0, 1, () => p.tone(AMBER).round(-7, -2.4, 14, 4.8, 2.3).tone(INK).disc(-0.9, -0.9, 0.45).disc(0.9, -0.9, 0.45).disc(-0.9, 0.9, 0.45).disc(0.9, 0.9, 0.45).rect(-2.8, -2.4, 0.45, 4.8).rect(2.35, -2.4, 0.45, 4.8), -36),
  pulse: (p: Pen) => p.tone(AMBER).path("M-7 .6H-3.6L-2 -4.8L.8 5.6L2.6 -.8L3.4 .6H7", 1.5),
  sums: (p: Pen) => { p.tone(AMBER).round(-4.6, -6.6, 9.2, 13.2, 1).tone(INK).rect(-3.3, -5.3, 6.6, 2.6); for (let i = 0; i < 9; i++) p.rect(-3.3 + (i % 3) * 2.45, -1.6 + Math.floor(i / 3) * 2.4, 1.7, 1.6); return p; },
  mic: (p: Pen) => p.tone(AMBER).round(-2.3, -7, 4.6, 8, 2.3).ring(0, -1.4, 4.4, 1.1, 0, Math.PI).rect(-0.55, 2.8, 1.1, 2.8).round(-2.8, 5.4, 5.6, 1.4, 0.6).tone(INK).rect(-2.3, -4.6, 2.6, 0.55).rect(-2.3, -2.9, 2.6, 0.55),
  note: (p: Pen) => p.tone(AMBER).oval(-3.4, 4.6, 2.3, 1.8, -18).oval(3.6, 3.2, 2.3, 1.8, -18).path("M-2.3 4.4V-5L5 -6.8V2.8H3.8V-3.4L-1.1 -2.2V4.4Z"),
  phones: (p: Pen) => p.tone(AMBER).ring(0, 0.4, 6, 1.4, Math.PI, T).round(-6.8, 0, 3.3, 5.8, 1.3).round(3.5, 0, 3.3, 5.8, 1.3),
  floppy: (p: Pen) => p.tone(AMBER).path("M-5.6 -5.8H3.8L5.8 -3.8V5.8H-5.6Z").tone(INK).rect(-2.8, -5.8, 5.2, 3.6).rect(-3.6, 0.2, 7.2, 4.4).tone(AMBER).rect(0.6, -5.2, 1.1, 2.4).rect(-2.6, 1.4, 5.2, 0.6).rect(-2.6, 2.8, 5.2, 0.6),
  phone: (p: Pen) => p.tone(AMBER).round(-3.7, -6.8, 7.4, 13.6, 1.3).tone(INK).rect(-2.8, -5, 5.6, 8.8).tone(AMBER).round(-1.9, -3.8, 3, 1.4, 0.6).round(-1.1, -1.6, 3, 1.4, 0.6).round(-1.9, 0.6, 2.2, 1.4, 0.6).tone(INK).disc(0, 5.3, 0.6),
  cursor: (p: Pen) => p.tone(AMBER).path("M-4 -6.8L5.4 1.6L1.4 2L3.8 6.2L1.6 7.2L-.8 2.9L-4 5.8Z"),
  folder: (p: Pen) => p.tone(AMBER).path("M-6.6 -4.8H-1.6L-.2 -3.2H6.6V5H-6.6Z").tone(INK).rect(-6.6, -1.7, 13.2, 0.6),
  bin: (p: Pen) => p.tone(AMBER).path("M-4.4 -3H4.4L3.6 6.6H-3.6Z").rect(-5.6, -5, 11.2, 1.4).rect(-1.6, -6.4, 3.2, 1.4).tone(INK).rect(-2.2, -1.4, 0.8, 6.2).rect(-0.4, -1.4, 0.8, 6.2).rect(1.4, -1.4, 0.8, 6.2),
  cube: (p: Pen) => p.tone(AMBER).poly(0, -7, 6, -3.6, 0, -0.2, -6, -3.6).poly(-6, -2.6, -0.5, 0.6, -0.5, 7, -6, 3.8).tone(AMBER).poly(6, -2.6, 0.5, 0.6, 0.5, 7, 6, 3.8).tone(INK).poly(6, -2.6, 0.5, 0.6, 0.5, 7, 6, 3.8),
  arm: (p: Pen) => p.tone(AMBER).round(-6.4, 5, 7, 1.8, 0.6).path("M-3 5L-3.6 -1.6L2.2 -4.6", 1.8).disc(-3.6, -1.6, 1.5).disc(2.2, -4.6, 1.4).path("M2.6 -4.4L5.4 -2.8L4 0M2.6 -4.4L1.6 -1.4L3 .6", 1.1),
  funnel: (p: Pen) => p.tone(AMBER).path("M-6.6 -6H6.6L1.5 .8V5.2L-1.5 7V.8Z").tone(INK).rect(-4.4, -4.6, 8.8, 0.7),
  tap: (p: Pen) => p.tone(AMBER).path("M-6.6 -2.4H1C4 -2.4 5.4 -.8 5.4 2H2.6C2.6 .8 2.2 .4 1 .4H-6.6Z").rect(-2.6, -5.4, 1.4, 3.2).round(-4.8, -6.6, 5.8, 1.5, 0.7).path("M4 3.2C5 4.6 5.4 5.2 5.4 5.9A1.4 1.4 0 0 1 2.6 5.9C2.6 5.2 3 4.6 4 3.2Z"),
  brick: (p: Pen) => p.tone(AMBER).rect(-6, -5, 12, 11).tone(INK).rect(-6, -1.5, 12, 0.6).rect(-6, 2.1, 12, 0.6).rect(-0.3, -5, 0.6, 3.6).rect(-3.3, -1.4, 0.6, 3.6).rect(2.7, -1.4, 0.6, 3.6).rect(-0.3, 2.6, 0.6, 3.6),
  links: (p: Pen) => p.at(0, 0, 1, () => { p.tone(AMBER).round(-7.4, -2.4, 8, 4.8, 2.4).round(-0.6, -2.4, 8, 4.8, 2.4).tone(GROUND).round(-5.9, -0.9, 5, 1.8, 0.9).round(0.9, -0.9, 5, 1.8, 0.9); }, -38),
  noentry: (p: Pen) => p.tone(AMBER).path("M-2.6 -6.4H2.6L6.4 -2.6V2.6L2.6 6.4H-2.6L-6.4 2.6V-2.6Z").tone(INK).rect(-4, -1.1, 8, 2.2),
  fence: (p: Pen) => { p.tone(AMBER); for (let i = 0; i < 4; i++) p.path(`M${-6.4 + i * 3.5} 6V-3.6L${-5.25 + i * 3.5} -5.6L${-4.1 + i * 3.5} -3.6V6Z`); return p.rect(-7, -1.8, 14, 1.2).rect(-7, 2.6, 14, 1.2); },

  // living things
  bird: (p: Pen) => p.tone(AMBER).path("M-7 -1.6L-4 -3.4C-1.6 -4.6 .4 -1.8 1.6 -2C2.4 -5 4.6 -6.8 7 -7C7 -3.4 5.6 2.8 .8 4.2L-2.2 7L-2.6 4.2C-5.4 3.2 -4.4 -.6 -7 -1.6Z").tone(INK).disc(-3.4, -1.7, 0.5),
  parrot: (p: Pen) => p.tone(AMBER).path("M-1 -6.8C2.6 -7 4.6 -4.4 4.4 -1C4.2 2.4 2 4.4 .6 7L-1 3.6C-3 2.4 -3.6 -.4 -3 -2.8L-5 -2.4C-5.4 -5 -3.8 -6.7 -1 -6.8Z").tone(INK).disc(-1.2, -4.4, 0.75).path("M.6 -1.6C2.4 -1 2.4 1.4 .8 3.4", 0.7),
  owl: (p: Pen) => p.tone(AMBER).path("M-5 -6.6L-2.4 -5.4H2.4L5 -6.6V1.4C5 4.8 3 6.8 0 6.8C-3 6.8 -5 4.8 -5 1.4Z").tone(INK).disc(-2.2, -2.2, 1.9).disc(2.2, -2.2, 1.9).tone(AMBER).disc(-2.2, -2.2, 0.8).disc(2.2, -2.2, 0.8).tone(INK).poly(-0.7, -0.7, 0.7, -0.7, 0, 1).path("M-2.2 3.4L-1.1 4.4L0 3.4L1.1 4.4L2.2 3.4", 0.6),
  fox: (p: Pen) => p.tone(AMBER).path("M-6.4 -6.4L-2.4 -3.6H2.4L6.4 -6.4L5.8 .6L0 6.6L-5.8 .6Z").tone(INK).path("M-3.8 -1.2L-1.4 -.2L-3.2 .6ZM3.8 -1.2L1.4 -.2L3.2 .6Z").disc(0, 5.6, 1),
  cat: (p: Pen) => p.tone(AMBER).path("M-5.8 -6.6L-2.6 -4.4H2.6L5.8 -6.6V.8C5.8 4.4 3.2 6.4 0 6.4C-3.2 6.4 -5.8 4.4 -5.8 .8Z").tone(INK).almond(-2.5, -0.4, 2.8, 2.6).almond(2.5, -0.4, 2.8, 2.6).path("M-1.6 3.2L0 2.2L1.6 3.2", 0.7),
  sheep: (p: Pen) => p.tone(AMBER).disc(-2.4, -1.4, 3).disc(1.4, -2.6, 3).disc(3.4, 0.4, 2.8).disc(-0.4, 1.4, 3).rect(-2.8, 2.6, 1.3, 4).rect(2.4, 2.4, 1.3, 4.2).path("M-6.8 -3.6H-3.2V.4C-3.2 1.6 -6.8 1.6 -6.8 .4Z").tone(INK).path("M-6.4 -3.4H-3.6V.2C-3.6 1.2 -6.4 1.2 -6.4 .2Z").tone(AMBER).disc(-5, -1.7, 0.5),
  wolf: (p: Pen) => p.tone(AMBER).path("M-2.4 -7L-.6 -4.4L6.8 -2L6.4 .2L2.4 1.2L3 2.4L.8 3L2 6.8H-6.4C-6 2 -5.8 -2.6 -2.4 -7Z").tone(INK).poly(-0.8, -3, 1.2, -2.4, -0.4, -1.8).path("M2.6 .2L3.2 -.6L3.8 .1L4.4 -.7L5 -.1", 0.45),
  pony: (p: Pen) => p.tone(AMBER).path("M-3.8 6.6H4.2V5C3.2 2.2 4.6 0 4 -2.8C3.4 -5 1.4 -6.2 -.4 -6.2L-1 -7.2L-2 -5.6C-3.4 -4.4 -4.8 -2.4 -5.2 -.8L-3.8 .9L-1.4 -.3C-1.4 1.9 -3.8 2.9 -3.8 5Z").tone(INK).disc(-1.4, -3.4, 0.7).rect(-3.8, 4.5, 8, 0.5),
  snake: (p: Pen) => p.tone(AMBER).path("M-6 5.4C0 7.4 3.4 4.8 0 1.8C-3.2 -1 -3 -4.4 2.6 -4.6", 2.3).oval(4.2, -4.7, 2.5, 1.9).path("M6.4 -4.6L7.6 -5.2M6.4 -4.6L7.6 -4", 0.4).tone(INK).disc(4.6, -5.3, 0.45),
  spider: (p: Pen) => p.tone(AMBER).disc(0, 1.4, 3.1).disc(0, -2.4, 1.9).path("M-1.6 -2L-4.2 -5L-6.4 -2.6M-2 0L-5 -1.2L-6.8 2M-2.4 1.8L-5 1.8L-6.2 5.6M-1.8 3.4L-3.4 4.4L-3.2 7M1.6 -2L4.2 -5L6.4 -2.6M2 0L5 -1.2L6.8 2M2.4 1.8L5 1.8L6.2 5.6M1.8 3.4L3.4 4.4L3.2 7", 0.65).tone(INK).path("M0 .2L1 1.6L0 3L-1 1.6Z"),
  bee: (p: Pen) => p.tone(AMBER).oval(-2, -3.6, 2, 3.2, -28).oval(2, -3.6, 2, 3.2, 28).oval(0, 1.8, 3.1, 4.7).tone(INK).rect(-2.9, 0.2, 5.8, 1).rect(-3.1, 2.2, 6.2, 1).rect(-2.6, 4.2, 5.2, 0.9),
  butterfly: (p: Pen) => p.tone(AMBER).oval(-3.4, -2.6, 2.9, 3.8, -24).oval(3.4, -2.6, 2.9, 3.8, 24).oval(-2.8, 3, 2.2, 2.9, 24).oval(2.8, 3, 2.2, 2.9, -24).round(-0.6, -4.6, 1.2, 10, 0.6).tone(INK).disc(-3.6, -2.8, 1.2).disc(3.6, -2.8, 1.2).disc(-2.9, 3.2, 0.8).disc(2.9, 3.2, 0.8),
  whale: (p: Pen) => p.tone(AMBER).path("M-7 .4C-7 -3 -4 -4.4 -.8 -4.2C2.6 -4 3.6 -.8 5 -1.4C5 -3.4 4.2 -4.4 3.4 -5.2C5.2 -5 6 -4.2 6.4 -3.4C6.8 -4.4 7.4 -4.8 7.4 -4.8C7.6 -1 6.4 5 -.6 5C-4.4 5 -7 3.6 -7 .4Z").tone(INK).disc(-4.2, -0.8, 0.6).path("M-6.6 2.2C-4 3.4 -1.4 3.2 .8 2", 0.6),
  shark: (p: Pen) => p.tone(AMBER).path("M-3.8 2.4C-3 -2 -.4 -5.2 3.6 -6.4C2.6 -3.4 3 -.4 4.8 2.4Z").path("M-7 4C-5.8 3 -4.6 3 -3.5 4C-2.3 5 -1.2 5 0 4C1.2 3 2.3 3 3.5 4C4.6 5 5.8 5 7 4V5.8C5.8 6.8 4.6 6.8 3.5 5.8C2.3 4.8 1.2 4.8 0 5.8C-1.2 6.8 -2.3 6.8 -3.5 5.8C-4.6 4.8 -5.8 4.8 -7 5.8Z"),
  snail: (p: Pen) => p.tone(AMBER).disc(0.8, -0.8, 4.2).path("M-7 -2.4C-6.4 -.2 -5.6 1.6 -4 2.6H6.6C6 4.4 5 5 3.4 5H-4.6C-6.6 4.4 -7.4 1.2 -7 -2.4Z").tone(INK).path("M.8 -.8C1.6 -1.8 -.6 -2.4 -.8 -.8C-1 1.2 2.8 1.4 3 -.8C3.2 -3.4 0 -4 -1.6 -2.6", 0.7),
  ghost: (p: Pen) => p.tone(AMBER).path("M-5 6.8V-1.6A5 5 0 0 1 5 -1.6V6.8L3.3 5.2L1.7 6.8L0 5.2L-1.7 6.8L-3.3 5.2Z").tone(INK).oval(-1.9, -1.4, 1, 1.5).oval(1.9, -1.4, 1, 1.5),
  dna: (p: Pen) => p.tone(AMBER).path("M-2.8 -7C-2.8 -3.4 2.8 -3.4 2.8 0C2.8 3.4 -2.8 3.4 -2.8 7M2.8 -7C2.8 -3.4 -2.8 -3.4 -2.8 0C-2.8 3.4 2.8 3.4 2.8 7", 1.2).path("M-2.2 -5.6H2.2M-2.4 -.6H2.4M-2.4 .9H2.4M-2.2 5.6H2.2", 0.7),
  virus: (p: Pen) => { p.tone(AMBER).disc(0, 0, 3.7); for (let i = 0; i < 9; i++) p.at(0, 0, 1, () => p.rect(-0.4, -5.8, 0.8, 2.6).disc(0, -6, 0.95), i * 40); return p.tone(INK).disc(-1, -0.8, 0.9).disc(1.3, 0.7, 0.7).disc(-0.7, 1.7, 0.5); },
  leaf: (p: Pen) => p.tone(AMBER).path("M-5.6 6.4C-7 -1.6 -1.6 -6.8 6.6 -6.6C6.8 1.6 1.8 6.6 -4.2 5.2").tone(INK).path("M-5.4 6.6C-3 2 .2 -1.4 3.8 -3.8", 0.8),
  flower: (p: Pen) => { p.tone(AMBER); for (let i = 0; i < 7; i++) p.at(0, 0, 1, () => p.oval(0, -4.2, 1.8, 2.6), (i * 360) / 7); return p.disc(0, 0, 2.4).tone(INK).disc(0, 0, 1.8); },
  shroom: (p: Pen) => p.tone(AMBER).path("M-6.6 0C-6.6 -4.6 -3.4 -6.6 0 -6.6C3.4 -6.6 6.6 -4.6 6.6 0Z").path("M-2 .6H2C1.8 3 2.4 4.8 3 6.4H-3C-2.4 4.8 -1.8 3 -2 .6Z").tone(INK).disc(-2.8, -2.6, 1.1).disc(1.2, -4.2, 0.9).disc(3.6, -1.7, 0.9),
  oak: (p: Pen) => p.tone(AMBER).disc(0, -3.4, 3.6).disc(-3.4, -0.8, 2.9).disc(3.4, -0.8, 2.9).rect(-3, -2, 6, 3.6).path("M-.9 1H.9L1.8 7H-1.8Z"),
  cactus: (p: Pen) => p.tone(AMBER).round(-1.6, -7, 3.2, 12.4, 1.6).path("M-1 1.4H-3.4C-4.6 1.4 -5 .8 -5 -.4V-2.6M1 -.4H3.4C4.6 -.4 5 -1 5 -2.2V-4.4", 1.7).round(-3.8, 5.2, 7.6, 1.6, 0.5),
  carrot: (p: Pen) => p.at(0, 0, 1, () => p.tone(AMBER).path("M-2.6 -2.8C-2.6 -4.2 2.6 -4.2 2.6 -2.8C2.6 .8 1 5 0 7.4C-1 5 -2.6 .8 -2.6 -2.8Z").path("M0 -3.2V-7.2M0 -3.4L-2.6 -6.8M0 -3.4L2.6 -6.8", 0.9).tone(INK).rect(-2.4, -1.2, 2.4, 0.5).rect(0, 1, 1.8, 0.5), 34),
  fruit: (p: Pen) => p.tone(AMBER).path("M0 -2.8C1.4 -4.2 5.6 -4.2 5.6 .4C5.6 4 3.2 6.2 1.6 6.2C.8 6.2 .5 5.8 0 5.8C-.5 5.8 -.8 6.2 -1.6 6.2C-3.2 6.2 -5.6 4 -5.6 .4C-5.6 -4.2 -1.4 -4.2 0 -2.8Z").path("M.2 -3.4C.2 -4.8 .8 -5.8 1.6 -6.6", 0.8).tone(INK).path("M-3.8 .4C-3.8 -1 -3.2 -1.6 -2.4 -1.8", 0.7),

  // sky, sea, ground
  bolt: (p: Pen) => p.tone(AMBER).path("M1.4 -7.2L-4.4 1H-.6L-1.8 7.2L4.4 -1.8H.6Z"),
  rain: (p: Pen) => p.tone(AMBER).disc(-2.8, -2.4, 2.6).disc(1.6, -3.4, 3.2).disc(4, -1.8, 2.2).rect(-2.8, -2.2, 6.8, 2.4).path("M-3 2L-4 4.6M0 2L-1 4.6M3 2L2 4.6M-1.4 4.6L-2.2 6.6M1.8 4.6L1 6.6", 0.8),
  flake: (p: Pen) => { p.tone(AMBER); for (let i = 0; i < 6; i++) p.at(0, 0, 1, () => p.rect(-0.5, -6.8, 1, 6.8).path("M-1.9 -5.8L0 -4L1.9 -5.8", 0.8), i * 60); return p; },
  sun: (p: Pen) => { p.tone(AMBER).disc(0, 0, 3.2); for (let i = 0; i < 12; i++) p.at(0, 0, 1, () => p.poly(-0.7, -4.2, 0.7, -4.2, 0, -7.2), i * 30); return p; },
  crescent: (p: Pen) => p.tone(AMBER).path("M2.6 -6.2A6.6 6.6 0 1 0 6.4 3A5.4 5.4 0 1 1 2.6 -6.2Z").path("M4.6 -4.4L5.2 -2.8L6.8 -2.2L5.2 -1.6L4.6 0L4 -1.6L2.4 -2.2L4 -2.8Z"),
  star: (p: Pen) => { const xy: number[] = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.9 : 7, a = (i * Math.PI) / 5 - Math.PI / 2; xy.push(Math.cos(a) * r, Math.sin(a) * r + 0.4); } return p.tone(AMBER).poly(...xy); },
  orbit: (p: Pen) => { p.tone(AMBER).disc(0, 0, 1.8); for (let i = 0; i < 3; i++) p.at(0, 0, 1, () => { p.c.save(); p.c.scale(1, 0.36); p.ring(0, 0, 7, 0.9); p.c.restore(); }, 30 + i * 60); return p; },
  wave: (p: Pen) => p.tone(AMBER).path("M-7.2 5.6C-6 -2.6 -1.4 -7 4 -4.8C6 -4 6.6 -2.2 6.2 -.8C5.4 -2.4 3.6 -3 2.4 -1.8C.8 -.2 2 2.8 7.2 2.6V5.6Z").tone(INK).path("M-4.4 4C-3.4 .2 -1.6 -2 .6 -3", 0.7),
  peak: (p: Pen) => p.tone(AMBER).path("M-7.2 5.6L-2.2 -5.6L.8 .2L2.8 -2.8L7.2 5.6Z").tone(INK).path("M-2.2 -5.6L-.5 -2.3L-1.6 -1.4L-2.6 -2.6L-3.8 -2Z"),
  isle: (p: Pen) => p.tone(AMBER).path("M-6.8 5.2C-4 1.8 4 1.8 6.8 5.2Z").path("M-.6 3C-.4 .2 .2 -1.6 1.2 -3.4", 1.2).path("M1.2 -3.4C-.8 -6 -3.4 -5.6 -4.6 -3.6C-2.6 -4.2 -.8 -4 1.2 -3.4C.2 -1.8 -.4 -.6 -2.4 .2C-.2 .6 1.4 -1 1.2 -3.4C3.2 -3.4 4.6 -2.4 5.2 -.6C6 -3.2 4 -5.4 1.2 -3.4C2.4 -5 3.4 -5.8 4.8 -6C2.6 -7.2 1 -5.6 1.2 -3.4Z"),
  tent: (p: Pen) => p.tone(AMBER).path("M0 -5.6L7.2 5.8H-7.2Z").path("M0 -5.6L-1 -7.4M0 -5.6L1 -7.4", 0.6).tone(INK).path("M0 -1.6L2.4 5.8H-2.4Z"),
  domino: (p: Pen) => { p.tone(AMBER); [[-5.4, 0], [-2.4, 14], [0.6, 30], [3.4, 48]].forEach(([x, a]) => p.at(x!, 5.6, 1, () => p.round(-0.95, -10.4, 1.9, 10.4, 0.5), a)); return p; },

  // signs and play
  venn: (p: Pen) => p.tone(AMBER).ring(-2.4, 0, 4.4, 1.1).ring(2.4, 0, 4.4, 1.1),
  layers: (p: Pen) => p.tone(AMBER).poly(0, -6.4, 6.6, -3, 0, 0.4, -6.6, -3).poly(-6.6, -0.4, -4.6, -1.3, 0, 1.1, 4.6, -1.3, 6.6, -0.4, 0, 3).poly(-6.6, 2.4, -4.6, 1.5, 0, 3.9, 4.6, 1.5, 6.6, 2.4, 0, 5.8),
  yin: (p: Pen) => p.tone(AMBER).disc(0, 0, 6.4).tone(INK).path("M0 -5.6A5.6 5.6 0 0 1 0 5.6A2.8 2.8 0 0 1 0 0A2.8 2.8 0 0 0 0 -5.6Z").disc(0, -2.8, 0.9).tone(AMBER).disc(0, 2.8, 0.9),
  card: (p: Pen) => p.at(0, 0, 1, () => p.tone(AMBER).round(-4.4, -6.4, 8.8, 12.8, 1).tone(INK).path("M0 3.2C-3.6 .6 -3.4 -2.6 -1.6 -2.6C-.7 -2.6 -.2 -2 0 -1.4C.2 -2 .7 -2.6 1.6 -2.6C3.4 -2.6 3.6 .6 0 3.2Z").disc(-3, -5, 0.6).disc(3, 5, 0.6), 12),
  stick: (p: Pen) => p.tone(AMBER).round(-5.4, 2.4, 10.8, 4, 1).rect(-0.7, -3.4, 1.4, 6).disc(0, -4.6, 2.3).tone(INK).disc(3.2, 4.4, 0.9),
  gift: (p: Pen) => p.tone(AMBER).rect(-5.4, -1.2, 10.8, 7.4).rect(-6.2, -3.8, 12.4, 2.2).path("M0 -3.8C-4.4 -4 -4.4 -7.4 -2.2 -7C-.8 -6.8 -.2 -5 0 -3.8C.2 -5 .8 -6.8 2.2 -7C4.4 -7.4 4.4 -4 0 -3.8Z").tone(INK).rect(-0.8, -3.8, 1.6, 10),
  hat: (p: Pen) => p.tone(AMBER).path("M-3.8 -6.2H3.8L3.2 3H-3.2Z").round(-6.6, 3, 13.2, 1.9, 0.9).tone(INK).path("M-3.4 .4H3.4L3.25 2.2H-3.25Z"),
  specs: (p: Pen) => p.tone(AMBER).ring(-3.3, -2, 2.9, 1).ring(3.3, -2, 2.9, 1).rect(-0.8, -2.7, 1.6, 0.9).path("M0 2.6C-1.4 1 -3.6 1.4 -4.6 3C-5.2 4 -6 4 -6.6 3.6C-5.8 6 -1.6 6.4 0 4C1.6 6.4 5.8 6 6.6 3.6C6 4 5.2 4 4.6 3C3.6 1.4 1.4 1 0 2.6Z"),
  hardhat: (p: Pen) => p.tone(AMBER).path("M-5.2 2.4C-5.2 -2.8 -3 -5 0 -5C3 -5 5.2 -2.8 5.2 2.4Z").round(-7, 2.8, 14, 1.8, 0.9).tone(INK).rect(-0.7, -5, 1.4, 5.2).rect(-3.3, -3.4, 0.9, 3.4).rect(2.4, -3.4, 0.9, 3.4),
  buoy: (p: Pen) => { p.tone(AMBER).ring(0, 0, 6.6, 3.1); for (let i = 0; i < 4; i++) p.tone(INK).ring(0, 0, 6.6, 3.1, i * (T / 4) + 0.5, i * (T / 4) + 1.07); return p; },
  boot: (p: Pen) => p.tone(AMBER).path("M-4.4 -6.6H.8V.6C2.6 1.8 6.6 1.8 6.6 4.6V5H-4.4Z").rect(-4.4, 5.4, 11, 1.2).tone(INK).path("M-1 -4.4H.8M-1 -2.2H.8M-1 0H.8", 0.6),
  maze: (p: Pen) => p.tone(AMBER).path("M-5.8 -5.8H5.8V5.8H-5.8V-3H3V3H-3V-.2H.2", 1.2),
  tree2: (p: Pen) => p.tone(AMBER).path("M0 -7L4 -1.8H2.2L5.6 3.6H.9V6.8H-.9V3.6H-5.6L-2.2 -1.8H-4Z"),
  web: (p: Pen) => { p.tone(AMBER); for (let i = 0; i < 8; i++) p.at(0, 0, 1, () => p.rect(-0.25, -6.8, 0.5, 6.8), i * 45); for (const r of [2.4, 4.4, 6.4]) { let d = "M"; for (let i = 0; i < 8; i++) { const a = (i * T) / 8, b = a + T / 16; d += `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}Q${(Math.sin(b) * r * 0.76).toFixed(2)} ${(-Math.cos(b) * r * 0.76).toFixed(2)} `; } p.path(d + `0 ${-r}Z`, 0.5); } return p; },
  news: (p: Pen) => p.tone(AMBER).rect(-6, -6, 12, 12).tone(INK).rect(-4.8, -4.8, 9.6, 1.8).rect(-4.8, -1.8, 4.4, 4).rect(0.6, -1.8, 4.2, 0.7).rect(0.6, -0.1, 4.2, 0.7).rect(0.6, 1.5, 4.2, 0.7).rect(-4.8, 3.3, 9.6, 0.7).rect(-4.8, 4.7, 6, 0.6),
  ident: (p: Pen) => p.tone(AMBER).round(-6.6, -4.6, 13.2, 9.2, 1).tone(INK).disc(-3.3, -1.4, 1.5).path("M-5.6 3C-5.6 .2 -1 .2 -1 3Z").rect(1, -2.4, 4, 0.8).rect(1, -0.6, 4, 0.8).rect(1, 1.2, 2.6, 0.8),
  piggy: (p: Pen) => p.tone(AMBER).oval(0, 0.2, 5.4, 4.2).rect(-3.4, 2.8, 1.8, 3.6).rect(1.8, 2.8, 1.8, 3.6).round(-7, -1.2, 2.6, 2.8, 0.7).path("M-3.4 -3.6L-4 -6L-1.4 -4.2Z").path("M5 -.6C6.6 -1.4 6.4 .6 7.2 0", 0.7).tone(INK).disc(-3.2, -0.6, 0.55).round(-0.6, -3.2, 3, 0.7, 0.3),
  dates: (p: Pen) => { p.tone(AMBER).round(-5.8, -5.4, 11.6, 11.6, 0.8).rect(-3.6, -6.8, 1.3, 2.4).rect(2.3, -6.8, 1.3, 2.4).tone(INK).rect(-5.8, -2.8, 11.6, 0.7); for (let i = 0; i < 12; i++) if (i !== 6) p.rect(-4.3 + (i % 4) * 2.4, -1 + Math.floor(i / 4) * 2.3, 1.4, 1.4); return p; },
  curtain: (p: Pen) => p.tone(AMBER).rect(-7, -6.6, 14, 1.8).path("M-6.6 -4.8H-.4C-1 -.6 -3 2 -4.4 3.2L-4.2 6.6H-6.6ZM6.6 -4.8H.4C1 -.6 3 2 4.4 3.2L4.2 6.6H6.6Z"),
  puppet: (p: Pen) => p.tone(AMBER).round(-4.8, -7, 9.6, 1.2, 0.5).path("M-4 -6L-4.6 1.4M4 -6L4.6 1.4M0 -6V-3", 0.4).disc(0, -1.4, 1.9).path("M0 .8L-4.6 1.6M0 .8L4.6 1.6M0 .4V3.6L-2.2 7M0 3.6L2.2 7", 1.3),
  phoneCall: (p: Pen) => p.at(0, 0, 1, () => p.tone(AMBER).path("M-6.6 -1.6C-6.6 -4.6 6.6 -4.6 6.6 -1.6V.8H3V-.8C1 -1.4 -1 -1.4 -3 -.8V.8H-6.6Z"), -135),
  // characters that are pictures already
  ask: (p: Pen) => p.tone(AMBER).say("?"),
  bang: (p: Pen) => p.tone(AMBER).say("!"),
  and: (p: Pen) => p.tone(AMBER).say("&"),
  percent: (p: Pen) => p.tone(AMBER).say("%"),
  at: (p: Pen) => p.tone(AMBER).say("@"),
  hash: (p: Pen) => p.tone(AMBER).say("#"),
  aa: (p: Pen) => p.tone(AMBER).say("Aa"),
  abc: (p: Pen) => p.tone(AMBER).say("abc", 12.6, 8),
  braces: (p: Pen) => p.tone(AMBER).say("{ }", 12.6, 11),
  prompt: (p: Pen) => p.tone(AMBER).round(-6.8, -5.4, 13.6, 10.8, 1).tone(INK).path("M-4.6 -2.4L-2 0L-4.6 2.4", 1.1).rect(-0.8, 1.8, 4.6, 1.1),
  quote: (p: Pen) => p.tone(AMBER).say("”", 12, 9),
  same: (p: Pen) => p.tone(AMBER).rect(-5.6, -3.8, 11.2, 2.8).rect(-5.6, 1, 11.2, 2.8),
  unlike: (p: Pen) => p.tone(AMBER).rect(-5.6, -3.4, 11.2, 2.5).rect(-5.6, 0.9, 11.2, 2.5).at(0, 0, 1, () => p.rect(-0.9, -7, 1.8, 14), 28),
  plus: (p: Pen) => p.tone(AMBER).rect(-1.6, -6, 3.2, 12).rect(-6, -1.6, 12, 3.2).tone(INK).disc(0, 0, 0.9),
  wrong: (p: Pen) => p.at(0, 0, 1, () => p.tone(AMBER).rect(-1.5, -7, 3, 14).rect(-7, -1.5, 14, 3), 45),
} satisfies Record<string, (p: Pen) => unknown>;

export type ThingName = keyof typeof THINGS;
export const THING_NAMES = Object.keys(THINGS) as ThingName[];
