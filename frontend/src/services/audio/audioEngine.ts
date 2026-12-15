import type { AudioDeviceInfo, MicrophonePermissionState } from '../../types/assistant';

export interface AudioFrameMetrics {
  /** Normalized voice-gated level [0, 1] from actual speech-band microphone input */
  level: number;
  /** True only when speech-band energy exceeds the background noise gate */
  isVoiceActive: boolean;
  /** Time-domain waveform samples normalized [-1, 1] */
  waveform: Float32Array;
  /** Frequency-domain bins [0, 255] */
  frequencyBins: Uint8Array;
}

export interface AudioSupportStatus {
  mediaDevices: boolean;
  audioContext: boolean;
  mediaRecorder: boolean;
}

/**
 * Browser-native Web Audio API + MediaRecorder capture engine.
 * Reads real microphone input into an AnalyserNode without synthetic/random animation.
 */
export class BrowserAudioEngine {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private quietVoiceBoostEnabled = false;
  private timeDomainBuffer: Float32Array<ArrayBuffer> = new Float32Array(new ArrayBuffer(128 * 4));
  private frequencyBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(64));

  static checkSupport(): AudioSupportStatus {
    const hasMedia =
      typeof navigator !== 'undefined' &&
      typeof navigator.mediaDevices !== 'undefined' &&
      typeof navigator.mediaDevices.getUserMedia === 'function';
    const hasAudioCtx =
      typeof window !== 'undefined' &&
      (typeof window.AudioContext !== 'undefined' ||
        typeof (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext !== 'undefined');
    const hasRecorder = typeof window !== 'undefined' && typeof window.MediaRecorder !== 'undefined';

    return {
      mediaDevices: hasMedia,
      audioContext: hasAudioCtx,
      mediaRecorder: hasRecorder,
    };
  }

  static async queryPermissionState(): Promise<MicrophonePermissionState> {
    if (!BrowserAudioEngine.checkSupport().mediaDevices) {
      return 'unsupported';
    }
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const result = await navigator.permissions.query({
          name: 'microphone' as PermissionName,
        });
        if (result.state === 'granted' || result.state === 'denied' || result.state === 'prompt') {
          return result.state;
        }
      }
    } catch {
      // Permissions API for 'microphone' is unsupported in some browsers (e.g. Safari/Firefox)
    }
    return 'prompt';
  }

  static async listAudioDevices(): Promise<AudioDeviceInfo[]> {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.enumerateDevices
    ) {
      return [];
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices
        .filter((d) => d.kind === 'audioinput' || d.kind === 'audiooutput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label:
            d.label ||
            `${d.kind === 'audioinput' ? 'Microphone' : 'Speaker'} ${idx + 1}`,
          kind: d.kind as 'audioinput' | 'audiooutput',
        }));
    } catch {
      return [];
    }
  }

  async startCapture(
    deviceId?: string,
    options?: {
      quietVoiceEnhancement?: boolean;
      inputGainBoost?: number;
      automaticGainControl?: boolean;
      noiseSuppression?: boolean;
      echoCancellation?: boolean;
    }
  ): Promise<void> {
    const support = BrowserAudioEngine.checkSupport();
    if (!support.mediaDevices || !support.audioContext) {
      throw new Error('Web Audio API or MediaDevices is not supported in this browser.');
    }

    this.stopCapture();

    const baseAudioConstraints: MediaTrackConstraints = {
      echoCancellation: options?.echoCancellation ?? true,
      noiseSuppression: options?.noiseSuppression ?? true,
      autoGainControl: options?.automaticGainControl ?? true,
    };

    const constraints: MediaStreamConstraints = {
      audio:
        deviceId && deviceId !== 'default'
          ? { ...baseAudioConstraints, deviceId: { exact: deviceId } }
          : baseAudioConstraints,
    };

    try {
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
    } catch (err) {
      // Automatically fall back to default microphone if a previously selected device was disconnected
      if (
        deviceId &&
        deviceId !== 'default' &&
        err instanceof DOMException &&
        (err.name === 'OverconstrainedError' || err.name === 'NotFoundError')
      ) {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: baseAudioConstraints });
      } else {
        throw err;
      }
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    this.audioContext = new AudioCtx();
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }

    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = 512;
    this.analyser.smoothingTimeConstant = 0.35;

    this.timeDomainBuffer = new Float32Array(new ArrayBuffer(this.analyser.fftSize * 4));
    this.frequencyBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

    this.gainNode = this.audioContext.createGain();
    this.quietVoiceBoostEnabled = Boolean(options?.quietVoiceEnhancement);
    this.gainNode.gain.value = this.quietVoiceBoostEnabled
      ? Math.max(1, Math.min(3.5, options?.inputGainBoost ?? 1.8))
      : 1.0;

    this.sourceNode = this.audioContext.createMediaStreamSource(this.stream);
    this.sourceNode.connect(this.gainNode);
    this.gainNode.connect(this.analyser);

    if (support.mediaRecorder) {
      try {
        this.recordedChunks = [];
        this.mediaRecorder = new MediaRecorder(this.stream);
        this.mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            this.recordedChunks.push(event.data);
          }
        };
        this.mediaRecorder.start(250);
      } catch {
        // MediaRecorder optional if codec unsupported; AnalyserNode still works
        this.mediaRecorder = null;
      }
    }
  }

  setQuietVoiceEnhancement(enabled: boolean, gainBoost = 1.8): void {
    this.quietVoiceBoostEnabled = enabled;
    if (this.gainNode) {
      this.gainNode.gain.value = enabled ? Math.max(1, Math.min(3.5, gainBoost)) : 1.0;
    }
  }

  setMuted(muted: boolean): void {
    if (!this.stream) return;
    this.stream.getAudioTracks().forEach((track) => {
      track.enabled = !muted;
    });
  }

  readMetrics(): AudioFrameMetrics {
    if (!this.analyser || !this.audioContext) {
      return {
        level: 0,
        isVoiceActive: false,
        waveform: new Float32Array(64),
        frequencyBins: new Uint8Array(32),
      };
    }

    this.analyser.getFloatTimeDomainData(this.timeDomainBuffer);
    this.analyser.getByteFrequencyData(this.frequencyBuffer);

    // Focus strictly on human speech frequency band (~85 Hz - 3400 Hz)
    const binHz = this.audioContext.sampleRate / this.analyser.fftSize;
    const minBin = Math.max(1, Math.floor(85 / binHz));
    const maxBin = Math.min(this.frequencyBuffer.length - 1, Math.ceil(3400 / binHz));

    let speechEnergySum = 0;
    let speechPeak = 0;
    const binCount = Math.max(1, maxBin - minBin + 1);
    for (let i = minBin; i <= maxBin; i += 1) {
      const val = this.frequencyBuffer[i];
      speechEnergySum += val;
      if (val > speechPeak) speechPeak = val;
    }
    const speechAvg = speechEnergySum / binCount;

    let sumSquares = 0;
    for (let i = 0; i < this.timeDomainBuffer.length; i += 1) {
      const sample = this.timeDomainBuffer[i];
      sumSquares += sample * sample;
    }
    const rms = Math.sqrt(sumSquares / this.timeDomainBuffer.length);

    // Voice-only noise gate: ignore low-level room hum / fan noise (slightly more sensitive when quiet voice boost is on)
    const minAvg = this.quietVoiceBoostEnabled ? 16 : 24;
    const minPeak = this.quietVoiceBoostEnabled ? 38 : 55;
    const minRms = this.quietVoiceBoostEnabled ? 0.011 : 0.018;
    const isVoiceActive = (speechAvg > minAvg && speechPeak > minPeak) || rms > minRms;
    let normalizedLevel = 0;
    if (isVoiceActive) {
      const bandScore = Math.max(0, (speechAvg - 20) / 115);
      const rmsScore = Math.max(0, (rms - 0.01) * 7.5);
      const combined = Math.min(1, bandScore * 0.65 + rmsScore * 0.35);
      normalizedLevel = Math.min(1, Math.pow(combined, 0.78));
    }

    return {
      level: normalizedLevel,
      isVoiceActive,
      waveform: this.timeDomainBuffer,
      frequencyBins: this.frequencyBuffer,
    };
  }

  stopCapture(): Blob | null {
    let recordedBlob: Blob | null = null;
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch {
        // Ignore stop errors
      }
    }
    if (this.recordedChunks.length > 0) {
      recordedBlob = new Blob(this.recordedChunks, { type: 'audio/webm' });
    }
    this.recordedChunks = [];
    this.mediaRecorder = null;

    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.gainNode) {
      this.gainNode.disconnect();
      this.gainNode = null;
    }
    if (this.analyser) {
      this.analyser.disconnect();
      this.analyser = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }

    return recordedBlob;
  }
}
