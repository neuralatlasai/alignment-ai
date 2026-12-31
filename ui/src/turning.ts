/** How softly it falls to a side when nothing hurries it. */
const SOFT = 6.4;

/** The object in the hand. One unit is half a turn, which is the way from one side to the next. */
export class Turning {
  /** How far it is turned away from the side it last rested on. The sign is the direction. */
  x = 0;
  /** Half turns a second. */
  v = 0;
  /** Where it falls to when let go. */
  goal = 0;
  held = false;
  /** How firmly it is caught: more so when it was thrown harder than the way that is left allows. */
  private firm = 0;
  /** How far it gives when there is no side that way. */
  static readonly GIVE = 0.09;

  get still() { return !this.held && this.x === 0 && this.goal === 0; }

  /** Move by hand. `open` tells whether there is a side in the direction it leans. */
  pull(by: number, seconds: number, open: (sign: number) => boolean) {
    const next = this.x + by, free = open(Math.sign(next));
    this.x = free ? next : Math.sign(next) * Math.min(Turning.GIVE, Math.abs(this.x) + Math.abs(by) * 0.25);
    // a busy browser hands over several moves at once, which is not a faster hand
    this.v = free ? this.v * 0.55 + (by / Math.max(seconds, 1 / 240)) * 0.45 : 0;
  }

  /** Let go: it falls to the side it is nearest to, or on through more of them when thrown. */
  drop(open: (sign: number) => boolean, most = Infinity) {
    this.held = false;
    const aim = this.x + this.v * 0.3, goal = Math.abs(aim) < 0.22 ? 0 : Math.sign(aim) * Math.max(1, Math.round(Math.abs(aim)));
    this.goal = goal && open(Math.sign(goal)) ? Math.max(-most, Math.min(most, goal)) : 0;
    const left = Math.abs(this.goal - this.x), toward = this.v * Math.sign(this.goal - this.x);
    this.firm = left && toward > 0 ? Math.min(24, toward / left) : 0;
    if (toward > Math.max(this.firm, SOFT) * left) this.v *= (Math.max(this.firm, SOFT) * left) / toward;
    // away from where it will rest it may only drift
    if (toward < 0) this.v = Math.max(-1, Math.min(1, this.v));
  }

  /** One frame. Returns 1 or -1 when it arrives at the next side, which then becomes the side at rest. */
  step(seconds: number): -1 | 0 | 1 {
    if (!this.held && (this.x !== this.goal || this.v)) {
      // a spring that never overshoots. Many sides to go make it stiffer, and it stays so until it rests: a softer one could not catch it
      const far = Math.abs(this.goal - this.x), stiff = (this.firm = Math.max(this.firm, SOFT + Math.min(14, Math.max(0, far - 1) * 5)));
      const d = this.x - this.goal, pull = (this.v + stiff * d) * seconds, fade = Math.exp(-stiff * seconds);
      this.x = this.goal + (d + pull) * fade;
      this.v = (this.v - stiff * pull) * fade;
      // one degree from the end nobody can see the rest of the way
      if (Math.abs(this.x - this.goal) < 0.006 && Math.abs(this.v) < 0.06) { this.x = this.goal; this.v = this.firm = 0; }
    }
    if (Math.abs(this.x) < 1) return 0;
    const sign = this.x > 0 ? 1 : -1;
    this.x -= sign;
    if (!this.held) this.goal -= sign;
    return sign;
  }
}
