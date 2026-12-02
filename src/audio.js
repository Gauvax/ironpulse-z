// IronPulse Z — Synthétiseur Sonore Shonen & HUD Tactique SFX (Web Audio API natif, 0 dépendance)
window.IronPulse = window.IronPulse || {};

(function (ns) {
  let audioCtx = null;

  function getAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function isSoundAllowed(forceAllow) {
    if (forceAllow === true) return true;
    try {
      const state = ns.Storage ? ns.Storage.getState() : null;
      if (state && state.profile && state.profile.soundEnabled === false) return false;
    } catch (e) {}
    return true;
  }

  function playTone(freqStart, freqEnd, durationSec, waveType, gainPeak, panVal, forceAllow) {
    if (!isSoundAllowed(forceAllow)) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = waveType || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);
      }

      gain.gain.setValueAtTime(gainPeak || 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      if (ctx.createStereoPanner && panVal !== undefined) {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, panVal)), now);
        osc.connect(gain);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        osc.connect(gain);
        gain.connect(ctx.destination);
      }

      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch (e) {
      // Audio bloqué ou non disponible
    }
  }

  // --- MOTEUR HAPTIQUE SHŌNEN (VIBRATION API) ---
  function isHapticsSupported() {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  function isHapticsAllowed() {
    if (!isHapticsSupported()) return false;
    try {
      const state = ns.Storage ? ns.Storage.getState() : null;
      if (state && state.profile && state.profile.vibrationEnabled === false) return false;
    } catch (e) {}
    return true;
  }

  function triggerHaptic(pattern) {
    if (!isHapticsAllowed()) return false;
    try {
      return navigator.vibrate(pattern);
    } catch (e) {
      return false;
    }
  }

  function hapticTempoTick(phase, count) {
    if (phase === 'ecc') {
      triggerHaptic(count === 1 ? 24 : 14);
    } else if (phase === 'pause-bot' || phase === 'pause') {
      triggerHaptic([28, 35, 28]);
    } else if (phase === 'conc' || phase === 'conc-burst' || phase === 'conc-go') {
      triggerHaptic([45, 25, 80]);
    }
  }

  function hapticImpactHeavy() {
    triggerHaptic([75, 30, 120, 40, 220]);
  }

  function hapticLevelUp() {
    triggerHaptic([25, 45, 30, 45, 40, 45, 55, 40, 75, 35, 110, 30, 160]);
  }

  // 1. BIP HUD TACTIQUE HIGH-TECH (Clics UI & Mesures)
  function playTacticalBeep(pitchShift) {
    const baseFreq = 880 * (pitchShift || 1.0);
    playTone(baseFreq, baseFreq * 1.35, 0.05, 'triangle', 0.08);
  }

  function playTap() {
    playTone(960, 1280, 0.04, 'triangle', 0.06);
  }

  // Alias rétrocompatible
  const playScouterBeep = playTacticalBeep;

  // 1b. SOUFFLE D'AURA DE KI (Bruit blanc + filtre passe-bas résonant, 0 dépendance)
  function playKiAuraBlast(forceAllow) {
    if (!isSoundAllowed(forceAllow)) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.4);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(150, now);
      filter.frequency.exponentialRampToValueAtTime(1200, now + 0.2);
      filter.frequency.exponentialRampToValueAtTime(100, now + 0.4);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.41);
    } catch (e) {
      // Audio bloqué ou non disponible
    }
  }

  // 1c. CARILLON DE FIN DE REPOS (Singleton AudioContext)
  function playRestDoneChime() {
    triggerHaptic([35, 30, 55]);
    playTone(880, 880, 0.14, 'sine', 0.14);
    setTimeout(() => playTone(1174.66, 1174.66, 0.28, 'sine', 0.16), 130);
  }

  // 1d. IMPACT FRAME MANGA (Flash visuel bref 240-280ms, 0 fuite DOM)
  function triggerImpactFrame(mode) {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }
      const container = document.querySelector('.app-shell-framed') || document.getElementById('app-root') || document.body;
      if (!container) return;

      const isHeavy = mode === 'heavy';
      const flash = document.createElement('div');
      flash.className = isHeavy ? 'ipz-impact-flash ipz-impact-flash--heavy' : 'ipz-impact-flash';

      if (isHeavy) {
        const ring = document.createElement('div');
        ring.className = 'ipz-impact-ring';
        flash.appendChild(ring);
      }

      container.appendChild(flash);
      setTimeout(() => {
        if (flash.parentNode) {
          flash.parentNode.removeChild(flash);
        }
      }, 280);
    } catch (e) {}
  }

  // 2. ÉVEIL DU MANA & SURCHARGE CINÉTIQUE (Validation de série / Power Burst)
  function playKiBurst(forceAllow) {
    triggerHaptic([35, 20, 60]);
    playKiAuraBlast(forceAllow);
    playTone(110, 440, 0.32, 'sawtooth', 0.14, undefined, forceAllow);
    setTimeout(() => playTone(330, 880, 0.28, 'triangle', 0.11, undefined, forceAllow), 60);
    setTimeout(() => playTone(660, 1320, 0.22, 'sine', 0.09, undefined, forceAllow), 120);
  }

  // 3. MONTÉE DE NIVEAU SHONEN (LEVEL UP TRIOMPHANT)
  function playLevelUp() {
    hapticLevelUp();
    triggerImpactFrame('burst');
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // Arpège Do Majeur
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        playTone(freq, freq * 1.02, 0.25, 'triangle', 0.12);
        playTone(freq * 0.5, freq * 0.51, 0.22, 'sine', 0.08);
      }, idx * 65);
    });
  }

  // 4. COUP CRITIQUE / IMPACT FRAME (Record battu ou Boss touché)
  function playImpactHeavy() {
    hapticImpactHeavy();
    triggerImpactFrame('heavy');
    playTone(180, 45, 0.22, 'square', 0.18);
    playTone(90, 30, 0.35, 'sine', 0.22);
    setTimeout(() => playTone(880, 220, 0.12, 'sawtooth', 0.08), 35);
  }

  // 5. GAIN DE PIÈCES D'OR 16-BIT (Boutique & Quêtes)
  function playCoinGold() {
    triggerHaptic(25);
    playTone(987.77, 987.77, 0.08, 'square', 0.09);
    setTimeout(() => playTone(1318.51, 1318.51, 0.22, 'square', 0.11), 75);
  }

  // 6. MÉTRONOME BIOMÉCANIQUE 3-1-1
  function playTempoTick(phase, count, forceAllow) {
    const normalizedPhase = phase === 'ecc-tick' ? 'ecc' : (phase === 'pause' ? 'pause-bot' : (phase === 'conc-go' ? 'conc-burst' : phase));
    hapticTempoTick(normalizedPhase, count);
    if (normalizedPhase === 'ecc') {
      const freq = count === 1 ? 740 : 587.33;
      playTone(freq, freq, 0.05, 'triangle', 0.075, undefined, forceAllow);
    } else if (normalizedPhase === 'pause-bot') {
      playTone(440, 520, 0.085, 'sine', 0.095, undefined, forceAllow);
    } else if (normalizedPhase === 'conc-burst') {
      playTone(659.25, 1174.66, 0.15, 'sawtooth', 0.1, undefined, forceAllow);
      setTimeout(() => playTone(783.99, 1318.5, 0.12, 'triangle', 0.08, undefined, forceAllow), 45);
    }
  }

  ns.Audio = {
    getAudioContext,
    isSoundAllowed,
    playTone,
    playTacticalBeep,
    playTap,
    playScouterBeep,
    playKiAuraBlast,
    playRestDoneChime,
    triggerImpactFrame,
    playKiBurst,
    playLevelUp,
    playImpactHeavy,
    playCoinGold,
    playTempoTick,
    isHapticsSupported,
    triggerHaptic,
    hapticTempoTick,
    hapticImpactHeavy,
    hapticLevelUp
  };
})(window.IronPulse);
