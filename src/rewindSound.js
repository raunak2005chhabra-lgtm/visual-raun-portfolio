// A cassette rewind, synthesised on the fly (no audio file to download):
// a clunk as the key goes down, the tape squealing and hissing faster as it
// winds, then a clack when it reaches the start.

let ctx = null;

function audio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function noiseBuffer(ac, seconds = 2) {
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

// a short mechanical knock: filtered noise burst plus a low thump
function knock(ac, out, at, { pitch = 110, bright = 1400, level = 0.9 } = {}) {
  const n = ac.createBufferSource();
  n.buffer = noiseBuffer(ac, 0.12);
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = bright;
  const ng = ac.createGain();
  ng.gain.setValueAtTime(level, at);
  ng.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
  n.connect(lp).connect(ng).connect(out);
  n.start(at);
  n.stop(at + 0.12);

  const o = ac.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(pitch, at);
  o.frequency.exponentialRampToValueAtTime(pitch * 0.5, at + 0.1);
  const og = ac.createGain();
  og.gain.setValueAtTime(level * 0.8, at);
  og.gain.exponentialRampToValueAtTime(0.001, at + 0.12);
  o.connect(og).connect(out);
  o.start(at);
  o.stop(at + 0.14);
}

/**
 * Start the rewind sound. Returns { setSpeed(0..1), stop() }.
 * Fails silently (returns a no-op) where audio isn't available.
 */
export function startRewindSound() {
  const noop = { setSpeed() {}, stop() {} };
  let ac;
  try {
    ac = audio();
  } catch {
    return noop;
  }
  if (!ac) return noop;

  const now = ac.currentTime;
  const master = ac.createGain();
  master.gain.value = 0.16;
  const comp = ac.createDynamicsCompressor();
  master.connect(comp).connect(ac.destination);

  knock(ac, master, now, { pitch: 120, bright: 1200, level: 0.9 }); // the REW key going down

  // the tape squeal: two slightly detuned tones through a narrow band,
  // with a little wow and flutter so it wobbles like a real deck
  const band = ac.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 6;
  band.frequency.value = 600;
  const squealGain = ac.createGain();
  squealGain.gain.value = 0;
  band.connect(squealGain).connect(master);

  const tones = [0, 7].map((detune) => {
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = 220;
    o.detune.value = detune;
    o.connect(band);
    return o;
  });
  const flutter = ac.createOscillator();
  flutter.frequency.value = 11;
  const flutterDepth = ac.createGain();
  flutterDepth.gain.value = 6;
  flutter.connect(flutterDepth);
  tones.forEach((o) => flutterDepth.connect(o.frequency));

  // tape hiss
  const hiss = ac.createBufferSource();
  hiss.buffer = noiseBuffer(ac, 2);
  hiss.loop = true;
  const hp = ac.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 2500;
  const hissGain = ac.createGain();
  hissGain.gain.value = 0;
  hiss.connect(hp).connect(hissGain).connect(master);

  // motor hum underneath
  const motor = ac.createOscillator();
  motor.type = 'triangle';
  motor.frequency.value = 55;
  const motorGain = ac.createGain();
  motorGain.gain.value = 0;
  motor.connect(motorGain).connect(master);

  const start = now + 0.05;
  [...tones, flutter, hiss, motor].forEach((n) => n.start(start));
  motorGain.gain.setTargetAtTime(0.18, start, 0.08);

  let stopped = false;
  return {
    // speed: 0 (still) to 1 (fastest)
    setSpeed(speed) {
      if (stopped) return;
      const s = Math.max(0, Math.min(1, speed));
      const t = ac.currentTime;
      const pitch = 180 + s * s * 1500;
      tones.forEach((o) => o.frequency.setTargetAtTime(pitch, t, 0.05));
      band.frequency.setTargetAtTime(pitch * 1.6, t, 0.05);
      squealGain.gain.setTargetAtTime(0.05 + s * 0.35, t, 0.05);
      hissGain.gain.setTargetAtTime(0.04 + s * 0.22, t, 0.05);
      motor.frequency.setTargetAtTime(55 + s * 40, t, 0.08);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      const t = ac.currentTime;
      [squealGain, hissGain, motorGain].forEach((g) => {
        g.gain.cancelScheduledValues(t);
        g.gain.setTargetAtTime(0, t, 0.03);
      });
      knock(ac, master, t + 0.02, { pitch: 160, bright: 2600, level: 0.7 }); // the deck stops: clack
      const end = t + 0.4;
      [...tones, flutter, hiss, motor].forEach((n) => {
        try {
          n.stop(end);
        } catch {
          /* already stopped */
        }
      });
      setTimeout(() => master.disconnect(), 600);
    },
  };
}
