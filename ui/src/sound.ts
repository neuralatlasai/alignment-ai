/** Two notes, one for each layer. In line they are one note. Apart, they beat against each other, faster the further apart. */
const NOTE = 196;
/** The strings of the lines: five notes to the octave that go with that note in any order, from the D below it up. */
const LOWEST = NOTE * 0.75, STEPS = [0, 2, 5, 7, 9];

export class Sound {
  on = false;
  private out: GainNode | undefined;
  private people: OscillatorNode | undefined;
  private strings: AudioNode | undefined;
  private readonly plucked = new Map<number, AudioBuffer>();

  /** Browsers allow sound only after a press, so everything is made here. */
  toggle(): boolean {
    this.on = !this.on;
    if (!this.out) {
      const audio = new AudioContext(), soft = new BiquadFilterNode(audio, { frequency: 900 });
      this.out = new GainNode(audio, { gain: 0 });
      this.out.connect(soft).connect(audio.destination);
      const voice = (frequency: number) => {
        const v = new OscillatorNode(audio, { type: "triangle", frequency });
        v.connect(this.out!);
        v.start();
        return v;
      };
      voice(NOTE);
      this.people = voice(NOTE);
      // many strings at once must not get louder than one
      this.strings = new DynamicsCompressorNode(audio, { threshold: -20, ratio: 8 });
      this.strings.connect(audio.destination);
    }
    const audio = this.out.context as AudioContext;
    void (this.on ? audio.resume() : audio.suspend());
    return this.on;
  }

  /** `slip` in cards at the rim. One card apart is seven beats a second. */
  set(slip: number) {
    if (!this.on || !this.out) return;
    const now = this.out.context.currentTime, off = Math.abs(slip);
    this.people!.frequency.setTargetAtTime(NOTE + slip * 7, now, 0.02);
    this.out.gain.setTargetAtTime(Math.min(1, off) * 0.09, now, off > 0.02 ? 0.03 : 0.4);
  }

  /** Pluck one string, from 0 to 1 hard. */
  pluck(string: number, hard: number) {
    if (!this.on || !this.strings) return;
    const audio = this.strings.context as AudioContext;
    let sound = this.plucked.get(string);
    if (!sound) this.plucked.set(string, sound = ring(audio, LOWEST * 2 ** (Math.floor(string / STEPS.length) + STEPS[string % STEPS.length]! / 12)));
    const note = new AudioBufferSourceNode(audio, { buffer: sound }), loud = new GainNode(audio, { gain: 0.12 + 0.26 * hard });
    note.connect(loud).connect(this.strings);
    note.start();
  }
}

/** A string as it really sounds: a burst of noise, as long as one swing, that goes round and round and gets a little softer each time. */
function ring(audio: BaseAudioContext, frequency: number): AudioBuffer {
  const rate = audio.sampleRate, sound = audio.createBuffer(1, Math.round(rate * 1.5), rate), out = sound.getChannelData(0), loop = Float32Array.from({ length: Math.round(rate / frequency) }, () => Math.random() * 2 - 1);
  // without a mean the string starts from rest, and without a hard edge it is a finger and not a plectrum
  const mean = loop.reduce((a, b) => a + b, 0) / loop.length;
  for (let i = 0; i < loop.length; i++) loop[i] = loop[i]! - mean;
  for (let i = 0; i < 2 * loop.length; i++) { const k = i % loop.length; loop[k] = (loop[k]! + loop[(k + 1) % loop.length]!) / 2; }
  for (let i = 0, k = 0; i < out.length; i++) {
    const next = (k + 1) % loop.length;
    out[i] = loop[k]! * Math.min(1, (out.length - i) / 2000);
    loop[k] = (loop[k]! + loop[next]!) * 0.4988;
    k = next;
  }
  return sound;
}
