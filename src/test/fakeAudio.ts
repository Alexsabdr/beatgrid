/**
 * Just enough of the Web Audio API to run the scheduler in tests: nodes connect and do nothing, and every
 * `start` is written down with its type and time, so a test can ask what would have sounded and when.
 */
export interface Started {
  kind: string;
  time: number;
}

class Param {
  value = 0;
  events: [string, number, number][] = [];
  setValueAtTime(v: number, t: number) {
    this.events.push(['set', v, t]);
    this.value = v;
    return this;
  }
  linearRampToValueAtTime(v: number, t: number) {
    this.events.push(['linear', v, t]);
    return this;
  }
  exponentialRampToValueAtTime(v: number, t: number) {
    if (v <= 0) throw new RangeError('exponential ramp to zero');
    this.events.push(['exp', v, t]);
    return this;
  }
  setTargetAtTime(v: number, t: number) {
    this.events.push(['target', v, t]);
    return this;
  }
  cancelScheduledValues(t: number) {
    this.events.push(['cancel', 0, t]);
    return this;
  }
}

class Node {
  outputs: Node[] = [];
  constructor(readonly ctx: FakeAudioContext) {}
  connect(to: Node) {
    this.outputs.push(to);
    return to;
  }
  disconnect() {
    this.outputs = [];
  }
}

class Source extends Node {
  started = -1;
  stopped = -1;
  constructor(
    ctx: FakeAudioContext,
    public kind: string,
  ) {
    super(ctx);
  }
  start(t = 0) {
    if (this.started >= 0) throw new Error('started twice');
    this.started = t;
    this.ctx.started.push({ kind: this.kind, time: t });
  }
  stop(t = 0) {
    this.stopped = t;
  }
}

export class FakeAudioContext {
  currentTime = 0;
  sampleRate = 8000;
  state: AudioContextState = 'suspended';
  started: Started[] = [];
  destination = new Node(this);

  createGain() {
    return Object.assign(new Node(this), { gain: new Param() });
  }
  createStereoPanner() {
    return Object.assign(new Node(this), { pan: new Param() });
  }
  createBiquadFilter() {
    return Object.assign(new Node(this), { type: 'lowpass', frequency: new Param(), Q: new Param() });
  }
  createDynamicsCompressor() {
    const p = () => new Param();
    return Object.assign(new Node(this), { threshold: p(), ratio: p(), attack: p(), release: p(), knee: p() });
  }
  createAnalyser() {
    return Object.assign(new Node(this), {
      fftSize: 2048,
      frequencyBinCount: 1024,
      getFloatTimeDomainData: (a: Float32Array) => a.fill(0),
      getByteFrequencyData: (a: Uint8Array) => a.fill(0),
    });
  }
  createOscillator() {
    return Object.assign(new Source(this, 'osc'), { type: 'sine', frequency: new Param() });
  }
  createBufferSource() {
    return Object.assign(new Source(this, 'noise'), { buffer: null as unknown, loop: false });
  }
  createBuffer(channels: number, length: number) {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { length, numberOfChannels: channels, getChannelData: (c: number) => data[c] };
  }
  async resume() {
    this.state = 'running';
  }
  async suspend() {
    this.state = 'suspended';
  }
  async close() {
    this.state = 'closed';
  }

  /** Moves the clock, as the sound card would. */
  advance(seconds: number) {
    this.currentTime += seconds;
  }

  asContext() {
    return this as unknown as AudioContext;
  }
}
