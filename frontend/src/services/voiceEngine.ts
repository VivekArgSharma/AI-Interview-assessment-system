import { ApiService } from './api';

export interface VoicePersona {
  id: string;
  name: string;
  gender: string;
  role: string;
  description: string;
}

export const DEFAULT_VOICES: VoicePersona[] = [
  {
    id: 'en-US-JennyNeural',
    name: 'Jenny (Natural Warm)',
    gender: 'Female',
    role: 'Executive Recruiter & Coach',
    description: 'Warm, conversational tone with realistic human inflection and clarity.'
  },
  {
    id: 'en-US-GuyNeural',
    name: 'Guy (Natural Authoritative)',
    gender: 'Male',
    role: 'Senior Engineering Architect',
    description: 'Measured, confident, and professional pacing ideal for technical deep dives.'
  },
  {
    id: 'en-US-AriaNeural',
    name: 'Aria (Natural Clear)',
    gender: 'Female',
    role: 'Assessment Director',
    description: 'Crisp articulation, high clarity, and engaging interview pacing.'
  },
  {
    id: 'en-GB-SoniaNeural',
    name: 'Sonia (Natural British)',
    gender: 'Female',
    role: 'Consultative Mentor',
    description: 'Refined British cadence with measured emphasis on strategic concepts.'
  },
  {
    id: 'en-US-ChristopherNeural',
    name: 'Christopher (Conversational)',
    gender: 'Male',
    role: 'Hiring Manager & Career Coach',
    description: 'Approachable, empathetic delivery ideal for constructive speech feedback.'
  }
];

export interface VisemeFrame {
  amplitude: number; // 0.0 to 1.0 (jaw opening & audio energy)
  viseme: 'rest' | 'pp' | 'aa' | 'ee' | 'oh' | 'oo' | 'th';
  isSpeaking: boolean;
  timestamp: number;
}

type VisemeListener = (frame: VisemeFrame) => void;
type VoiceStateListener = (isSpeaking: boolean) => void;

class VoiceEngine {
  private static instance: VoiceEngine | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private _isSpeaking: boolean = false;
  private listeners: Set<VoiceStateListener> = new Set();
  private visemeListeners: Set<VisemeListener> = new Set();
  private visemeAnimId: number | null = null;
  private currentAmplitude: number = 0;
  private currentViseme: 'rest' | 'pp' | 'aa' | 'ee' | 'oh' | 'oo' | 'th' = 'rest';
  private selectedVoiceId: string = 'en-US-JennyNeural';
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private boundaryPulse: number = 0;

  private constructor() {
    // Stop speaking when user navigates or closes
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => this.stop());
    }
  }

  static getInstance(): VoiceEngine {
    if (!this.instance) {
      this.instance = new VoiceEngine();
    }
    return this.instance;
  }

  getSelectedVoice(): string {
    return this.selectedVoiceId;
  }

  setSelectedVoice(voiceId: string) {
    this.selectedVoiceId = voiceId;
  }

  subscribe(listener: VoiceStateListener): () => void {
    this.listeners.add(listener);
    listener(this._isSpeaking);
    return () => this.listeners.delete(listener);
  }

  subscribeViseme(listener: VisemeListener): () => void {
    this.visemeListeners.add(listener);
    listener({
      amplitude: this.currentAmplitude,
      viseme: this.currentViseme,
      isSpeaking: this._isSpeaking,
      timestamp: Date.now()
    });
    return () => this.visemeListeners.delete(listener);
  }

  private broadcastViseme(frame: VisemeFrame) {
    this.currentAmplitude = frame.amplitude;
    this.currentViseme = frame.viseme;
    this.visemeListeners.forEach((fn) => fn(frame));
  }

  private setSpeaking(state: boolean) {
    this._isSpeaking = state;
    this.listeners.forEach((fn) => fn(state));
    if (!state) {
      this.stopVisemeTracking();
    }
  }

  private startVisemeTracking(audio: HTMLAudioElement | null) {
    this.stopVisemeTracking();
    const startTime = performance.now();
    let dataArray: Uint8Array<ArrayBuffer> | null = null;

    if (audio && typeof window !== 'undefined') {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          if (!this.audioContext) {
            this.audioContext = new AudioCtx();
          }
          if (this.audioContext.state === 'suspended') {
            this.audioContext.resume().catch(() => {});
          }
          const source = this.audioContext.createMediaElementSource(audio);
          const analyser = this.audioContext.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          analyser.connect(this.audioContext.destination);
          this.analyser = analyser;
          dataArray = new Uint8Array(analyser.frequencyBinCount);
        }
      } catch {
        this.analyser = null;
      }
    }

    const loop = () => {
      if (!this._isSpeaking) {
        this.broadcastViseme({ amplitude: 0, viseme: 'rest', isSpeaking: false, timestamp: Date.now() });
        return;
      }
      if (audio && (this.currentAudio !== audio || audio.paused || audio.ended)) {
        this.broadcastViseme({ amplitude: 0, viseme: 'rest', isSpeaking: false, timestamp: Date.now() });
        return;
      }

      const elapsed = (performance.now() - startTime) / 1000;
      let rawAmp = 0;
      let viseme: 'rest' | 'pp' | 'aa' | 'ee' | 'oh' | 'oo' | 'th' = 'rest';

      // Periodic natural consonant / breath closure gate (~4.5 syllables/sec + clause pauses)
      const syllableGate = Math.sin(elapsed * 14.5);
      const clausePause = Math.sin(elapsed * 1.9);

      if (this.analyser && dataArray) {
        this.analyser.getByteFrequencyData(dataArray);
        let lowSum = 0;
        let midSum = 0;
        let highSum = 0;
        for (let i = 2; i < 10; i++) lowSum += dataArray[i];
        for (let i = 10; i < 24; i++) midSum += dataArray[i];
        for (let i = 24; i < 42; i++) highSum += dataArray[i];

        const avgEnergy = (lowSum + midSum + highSum) / (40 * 255);
        // Apply noise floor so quiet pauses/breaths close the mouth completely
        const gatedEnergy = Math.max(0, avgEnergy * 2.4 - 0.14);
        // Modulate slightly with natural bilabial closure dips so lips touch on consonants
        const consonantDip = syllableGate < -0.58 ? 0.0 : 1.0;
        rawAmp = Math.min(1.0, gatedEnergy * consonantDip);

        if (rawAmp < 0.05) {
          viseme = consonantDip === 0 && avgEnergy > 0.06 ? 'pp' : 'rest';
        } else if (lowSum > midSum * 1.15) {
          viseme = 'oh';
        } else if (highSum > midSum * 0.85) {
          viseme = 'ee';
        } else if (rawAmp > 0.48) {
          viseme = 'aa';
        } else {
          viseme = Math.floor(elapsed * 6) % 2 === 0 ? 'th' : 'oo';
        }
      } else {
        // Natural syllabic speech with real zero-amplitude consonant closures & clause pauses
        this.boundaryPulse = Math.max(0, this.boundaryPulse * 0.85);
        const rawWave =
          Math.sin(elapsed * 15.0) * 0.48 +
          Math.sin(elapsed * 8.2) * 0.32 +
          Math.sin(elapsed * 23.0) * 0.2;
        // Rectify so negative half-cycles cleanly close the mouth (consonants / gaps)
        const activeSyllable = Math.max(0, rawWave + this.boundaryPulse * 0.35);
        const pauseMultiplier = clausePause > -0.35 ? 1.0 : 0.0;
        rawAmp = Math.min(1.0, activeSyllable * pauseMultiplier);

        const phase = (elapsed * 5.2) % 6.0;
        if (rawAmp < 0.07) viseme = phase < 1.5 ? 'pp' : 'rest';
        else if (phase < 1.3) viseme = 'aa';
        else if (phase < 2.5) viseme = 'ee';
        else if (phase < 3.6) viseme = 'oh';
        else if (phase < 4.7) viseme = 'th';
        else viseme = 'oo';
      }

      this.broadcastViseme({
        amplitude: rawAmp,
        viseme,
        isSpeaking: true,
        timestamp: Date.now()
      });

      this.visemeAnimId = requestAnimationFrame(loop);
    };

    this.visemeAnimId = requestAnimationFrame(loop);
  }

  private stopVisemeTracking() {
    if (this.visemeAnimId) {
      cancelAnimationFrame(this.visemeAnimId);
      this.visemeAnimId = null;
    }
    this.broadcastViseme({ amplitude: 0, viseme: 'rest', isSpeaking: false, timestamp: Date.now() });
  }

  get isSpeaking(): boolean {
    return this._isSpeaking;
  }

  /**
   * Main speech function.
   * Plays realistic studio-grade neural voice from backend edge-tts.
   * Seamlessly falls back to browser neural voices if network/backend is unavailable.
   */
  async speak(
    text: string,
    options?: {
      voice?: string;
      rate?: string;
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (err: any) => void;
    }
  ): Promise<void> {
    this.stop();

    const cleanText = text.trim();
    if (!cleanText) return;

    const chosenVoice = options?.voice || this.selectedVoiceId;

    // Strategy 1: High-Definition Realistic Human Neural Voice via Backend edge-tts
    try {
      const audioUrl = ApiService.getVoiceAudioUrl(cleanText, chosenVoice, options?.rate || '+0%');
      const audio = new Audio();
      audio.crossOrigin = 'anonymous';
      this.currentAudio = audio;

      audio.onplay = () => {
        if (this.currentAudio !== audio) return;
        this.setSpeaking(true);
        this.startVisemeTracking(audio);
        options?.onStart?.();
      };

      audio.onended = () => {
        if (this.currentAudio !== audio) return;
        this.stopVisemeTracking();
        this.setSpeaking(false);
        this.currentAudio = null;
        options?.onEnd?.();
      };

      audio.onerror = (e) => {
        // If audio was stopped or superseded, DO NOT trigger fallback!
        if (this.currentAudio !== audio) return;
        console.warn('Backend neural audio stream failed, falling back to browser SpeechSynthesis:', e);
        this.currentAudio = null;
        this.speakBrowserFallback(cleanText, options);
      };

      audio.src = audioUrl;
      await audio.play();
    } catch (e: any) {
      if (!this.currentAudio) return; // Already stopped
      console.warn('Backend neural audio play error:', e);
      this.currentAudio = null;
      this.speakBrowserFallback(cleanText, options);
    }
  }

  /**
   * Browser SpeechSynthesis Fallback with Natural Voice Selection and Prosody
   */
  private speakBrowserFallback(
    text: string,
    options?: {
      voice?: string;
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (err: any) => void;
    }
  ) {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      options?.onError?.(new Error('Speech synthesis not supported in this browser.'));
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    this.currentUtterance = utterance;

    // Pick best natural voice available in client browser
    const voices = window.speechSynthesis.getVoices();
    const naturalVoice =
      voices.find((v) => v.name.includes('Natural') || v.name.includes('Neural')) ||
      voices.find((v) => v.name.includes('Google') && v.lang.startsWith('en')) ||
      voices.find((v) => v.name.includes('Samantha') || v.name.includes('Daniel') || v.name.includes('Karen')) ||
      voices.find((v) => v.lang.startsWith('en-US')) ||
      voices.find((v) => v.lang.startsWith('en'));

    if (naturalVoice) {
      utterance.voice = naturalVoice;
    }

    utterance.rate = 1.0;
    utterance.pitch = 1.02; // Warm conversational pitch

    utterance.onstart = () => {
      this.setSpeaking(true);
      this.startVisemeTracking(null);
      options?.onStart?.();
    };

    utterance.onboundary = () => {
      this.boundaryPulse = 0.85;
    };

    utterance.onend = () => {
      this.setSpeaking(false);
      this.currentUtterance = null;
      options?.onEnd?.();
    };

    utterance.onerror = (err) => {
      this.setSpeaking(false);
      this.currentUtterance = null;
      options?.onError?.(err);
    };

    window.speechSynthesis.speak(utterance);
  }

  /**
   * Barge-in or stop speech immediately
   */
  stop() {
    this.stopVisemeTracking();
    if (this.currentAudio) {
      const a = this.currentAudio;
      this.currentAudio = null;
      a.onplay = null;
      a.onended = null;
      a.onerror = null;
      try {
        a.pause();
        a.currentTime = 0;
        a.src = '';
      } catch {}
    }

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    this.currentUtterance = null;

    if (this._isSpeaking) {
      this.setSpeaking(false);
    }
  }
}

export const voiceEngine = VoiceEngine.getInstance();
