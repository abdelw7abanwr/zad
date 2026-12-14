import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export type SoundEffectName =
  | 'tap'
  | 'tab'
  | 'prayer'
  | 'undo'
  | 'locked'
  | 'fanfare';

const SOUND_ASSETS: Record<SoundEffectName, number> = {
  tap: require('@/assets/sounds/tap.wav'),
  tab: require('@/assets/sounds/tab.wav'),
  prayer: require('@/assets/sounds/prayer.wav'),
  undo: require('@/assets/sounds/undo.wav'),
  locked: require('@/assets/sounds/locked.wav'),
  fanfare: require('@/assets/sounds/fanfare.wav'),
};

let isSoundGloballyEnabled = true;
let isHapticsGloballyEnabled = true;
let audioModeConfigured = false;
const nativePlayers: Partial<Record<SoundEffectName, AudioPlayer>> = {};

type WebAudioContextCtor = new () => AudioContext;
let webAudioCtx: AudioContext | null = null;

export function setSoundEnabled(enabled: boolean) {
  isSoundGloballyEnabled = enabled;
}

export function setHapticsEnabled(enabled: boolean) {
  isHapticsGloballyEnabled = enabled;
}

function getWebAudioContext(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  if (!webAudioCtx) {
    const Ctor =
      (
        window as unknown as {
          AudioContext?: WebAudioContextCtor;
          webkitAudioContext?: WebAudioContextCtor;
        }
      ).AudioContext ??
      (window as unknown as { webkitAudioContext?: WebAudioContextCtor })
        .webkitAudioContext;
    if (!Ctor) return null;
    webAudioCtx = new Ctor();
  }
  if (webAudioCtx.state === 'suspended') {
    void webAudioCtx.resume().catch(() => {});
  }
  return webAudioCtx;
}

function playWebWarmTone(
  ctx: AudioContext,
  startOffset: number,
  duration: number,
  freq: number,
  volume: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.012, duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.015);
}

function playWebSound(name: SoundEffectName) {
  const ctx = getWebAudioContext();
  if (!ctx) return;

  switch (name) {
    case 'tap':
      playWebWarmTone(ctx, 0, 0.024, 340, 0.06);
      playWebWarmTone(ctx, 0, 0.02, 190, 0.03);
      break;
    case 'tab':
      playWebWarmTone(ctx, 0, 0.028, 260, 0.055);
      playWebWarmTone(ctx, 0, 0.022, 390, 0.025);
      break;
    case 'prayer':
      playWebWarmTone(ctx, 0.0, 0.22, 293.66, 0.085);
      playWebWarmTone(ctx, 0.07, 0.24, 369.99, 0.085);
      playWebWarmTone(ctx, 0.14, 0.3, 440.0, 0.095);
      break;
    case 'undo':
      playWebWarmTone(ctx, 0.0, 0.075, 280, 0.055);
      playWebWarmTone(ctx, 0.04, 0.07, 220, 0.045);
      break;
    case 'locked':
      playWebWarmTone(ctx, 0.0, 0.065, 155, 0.075);
      playWebWarmTone(ctx, 0.055, 0.06, 130, 0.06);
      break;
    case 'fanfare':
      playWebWarmTone(ctx, 0.0, 0.24, 293.66, 0.08);
      playWebWarmTone(ctx, 0.08, 0.26, 369.99, 0.08);
      playWebWarmTone(ctx, 0.16, 0.3, 440.0, 0.09);
      playWebWarmTone(ctx, 0.24, 0.44, 587.33, 0.1);
      break;
  }
}

function triggerHaptic(name: SoundEffectName) {
  if (Platform.OS === 'web' || !isHapticsGloballyEnabled) return;
  try {
    switch (name) {
      case 'tap':
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case 'tab':
        void Haptics.selectionAsync();
        break;
      case 'prayer':
      case 'fanfare':
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'locked':
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      default:
        break;
    }
  } catch {
    // Ignore unsupported haptic hardware
  }
}

async function ensureNativeAudioMode() {
  if (audioModeConfigured || Platform.OS === 'web') return;
  audioModeConfigured = true;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
    });
  } catch {
    // Ignore audio session configuration errors
  }
}

export function playSound(name: SoundEffectName) {
  triggerHaptic(name);
  if (!isSoundGloballyEnabled) return;

  if (Platform.OS === 'web') {
    try {
      playWebSound(name);
    } catch {
      // Ignore browser autoplay restrictions
    }
    return;
  }

  void (async () => {
    try {
      await ensureNativeAudioMode();
      let player = nativePlayers[name];
      if (!player) {
        player = createAudioPlayer(SOUND_ASSETS[name]);
        player.volume =
          name === 'tap' || name === 'tab'
            ? 0.32
            : name === 'locked' || name === 'undo'
              ? 0.45
              : 0.6;
        nativePlayers[name] = player;
      }
      await player.seekTo(0);
      player.play();
    } catch {
      // Ignore playback errors gracefully
    }
  })();
}
