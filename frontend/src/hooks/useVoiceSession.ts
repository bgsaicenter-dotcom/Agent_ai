import { useCallback, useEffect, useRef } from 'react';
import { BrowserAudioEngine, type AudioFrameMetrics } from '../services/audio/audioEngine';
import { normalizeSpokenTranscript } from '../services/audio/transcriptNormalizer';
import { useAssistantStore } from '../stores/useAssistantStore';
import { useAppDataStore } from '../stores/useAppDataStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { ENV } from '../utils/env';
import { generateId } from '../utils/format';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionInstanceLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechRecognitionConstructorLike = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructorLike | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructorLike;
    webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export interface UseVoiceSessionOptions {
  onFinalTranscript?: (text: string) => void;
}

export function useVoiceSession(options?: UseVoiceSessionOptions) {
  const onFinalTranscriptRef = useRef(options?.onFinalTranscript);
  useEffect(() => {
    onFinalTranscriptRef.current = options?.onFinalTranscript;
  }, [options?.onFinalTranscript]);
  const engineRef = useRef<BrowserAudioEngine | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const shouldRecognizeRef = useRef(false);
  const startingRef = useRef(false);
  const sessionTokenRef = useRef<number>(0);
  const networkRetryTimerRef = useRef<number | null>(null);
  const lastVoiceActivityAtRef = useRef<number>(0);
  const lastCommittedRef = useRef<{ text: string; at: number }>({ text: '', at: 0 });
  const lastProcessedResultIdxRef = useRef<number>(-1);
  const prevLanguageRef = useRef<string>(useAssistantStore.getState().selectedLanguage);
  const rafRef = useRef<number | null>(null);
  const latestMetricsRef = useRef<AudioFrameMetrics>({
    level: 0,
    isVoiceActive: false,
    waveform: new Float32Array(128),
    frequencyBins: new Uint8Array(64),
  });

  const {
    state,
    isSessionActive,
    isMicEnabled,
    isSpeakerMuted,
    micPermission,
    selectedLanguage,
    selectedModel,
    setState,
    setSessionActive,
    setMicEnabled,
    setSpeakerMuted,
    setMicPermission,
    setAudioLevel,
    setInterimTranscript,
    setLastError,
    clearStopVoiceRequest,
    clearStartVoiceRequest,
  } = useAssistantStore();

  const selectedMicId = useSettingsStore((s) => s.voice.selectedMicId);
  const quietVoiceEnhancement = useSettingsStore((s) => s.voice.quietVoiceEnhancement);
  const inputGainBoost = useSettingsStore((s) => s.voice.inputGainBoost);
  const automaticGainControl = useSettingsStore((s) => s.voice.automaticGainControl);
  const noiseSuppression = useSettingsStore((s) => s.voice.noiseSuppression);
  const echoCancellation = useSettingsStore((s) => s.voice.echoCancellation);
  const logActivity = useAppDataStore((s) => s.logActivity);

  useEffect(() => {
    engineRef.current?.setQuietVoiceEnhancement(quietVoiceEnhancement, inputGainBoost);
  }, [quietVoiceEnhancement, inputGainBoost]);

  const supportStatus = BrowserAudioEngine.checkSupport();
  const speechRecognitionSupported = getSpeechRecognitionCtor() !== null;

  useEffect(() => {
    BrowserAudioEngine.queryPermissionState().then(setMicPermission);
  }, [setMicPermission]);

  const appendSpokenMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const assistantStore = useAssistantStore.getState();
      const dataStore = useAppDataStore.getState();

      let targetId = assistantStore.activeConversationId;
      if (!targetId) {
        const conv = dataStore.createConversation(
          selectedModel,
          selectedLanguage,
          trimmed.slice(0, 40)
        );
        targetId = conv.id;
        assistantStore.setActiveConversationId(conv.id);
      }

      dataStore.appendMessageToConversation(targetId, {
        id: generateId('msg'),
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
        inputMode: 'voice',
        status: 'completed',
      });

      dataStore.logActivity(
        'user_activity',
        'info',
        'User',
        'voice.transcribed',
        `Transcribed voice input (${trimmed.length} chars)`
      );

      if (!ENV.BACKEND_ENABLED) {
        const conv = useAppDataStore
          .getState()
          .conversations.find((c) => c.id === targetId);
        const alreadyNotified = conv?.messages.some(
          (m) => m.role === 'system' && m.status === 'awaiting_backend'
        );
        if (!alreadyNotified) {
          dataStore.appendMessageToConversation(targetId, {
            id: generateId('msg'),
            role: 'system',
            content:
              'Voice transcribed locally via browser SpeechRecognition. Connect your FastAPI + LangGraph backend to generate AI responses and invoke MCP tools.',
            timestamp: new Date().toISOString(),
            inputMode: 'voice',
            status: 'awaiting_backend',
          });
        }
      }
    },
    [selectedLanguage, selectedModel]
  );

  const stopSpeechRecognition = useCallback(() => {
    shouldRecognizeRef.current = false;
    if (networkRetryTimerRef.current !== null) {
      window.clearTimeout(networkRetryTimerRef.current);
      networkRetryTimerRef.current = null;
    }
    setInterimTranscript('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        if (typeof recognitionRef.current.abort === 'function') {
          recognitionRef.current.abort();
        } else {
          recognitionRef.current.stop();
        }
      } catch {
        // Ignore stop errors if already stopped
      }
      recognitionRef.current = null;
    }
  }, [setInterimTranscript]);

  const startSpeechRecognition = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    stopSpeechRecognition();
    shouldRecognizeRef.current = true;
    lastProcessedResultIdxRef.current = -1;

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    // Always honor an explicit language selection; only fall back to browser locale in 'auto' mode
    const resolvedLang =
      selectedLanguage && selectedLanguage !== 'auto'
        ? selectedLanguage
        : (typeof navigator !== 'undefined' && navigator.language) || 'en-US';
    recognition.lang = resolvedLang;

    recognition.onresult = (event) => {
      // Prevent TTS speaker output / echo from self-triggering a duplicate question
      if (useAssistantStore.getState().state === 'speaking') {
        return;
      }
      lastVoiceActivityAtRef.current = Date.now();
      let interim = '';
      let committedFinal = false;
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? '';
        if (result.isFinal) {
          if (i <= lastProcessedResultIdxRef.current) {
            continue;
          }
          lastProcessedResultIdxRef.current = i;
          const clean = normalizeSpokenTranscript(transcript, resolvedLang);
          if (clean) {
            const normKey = clean.toLowerCase();
            const now = Date.now();
            if (
              normKey === lastCommittedRef.current.text &&
              now - lastCommittedRef.current.at < 3500
            ) {
              continue;
            }
            lastCommittedRef.current = { text: normKey, at: now };
            committedFinal = true;
            if (onFinalTranscriptRef.current) {
              onFinalTranscriptRef.current(clean);
            } else {
              appendSpokenMessage(clean);
            }
          }
        } else {
          interim += transcript;
        }
      }
      const nextInterim = interim.trim();
      if (committedFinal && !nextInterim) {
        setInterimTranscript('');
      } else if (useAssistantStore.getState().interimTranscript !== nextInterim) {
        setInterimTranscript(nextInterim);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        shouldRecognizeRef.current = false;
        setLastError('Speech recognition permission was denied by the browser.');
      } else if (event.error === 'language-not-supported') {
        shouldRecognizeRef.current = false;
        setLastError(
          `Browser speech recognition does not support "${resolvedLang}" on this device. Connect Faster-Whisper backend for full multilingual recognition.`
        );
      } else if (event.error === 'network') {
        setLastError(
          'Network is slow or offline for browser speech-to-text. Microphone capture remains active; retrying...'
        );
        if (shouldRecognizeRef.current && networkRetryTimerRef.current === null) {
          networkRetryTimerRef.current = window.setTimeout(() => {
            networkRetryTimerRef.current = null;
            if (shouldRecognizeRef.current) {
              try {
                lastProcessedResultIdxRef.current = -1;
                recognition.start();
              } catch {
                // Ignore if already running
              }
            }
          }, 1500);
        }
      } else if (event.error === 'audio-capture') {
        setLastError('Microphone was disconnected or is in use by another application.');
      }
    };

    recognition.onend = () => {
      // Browser SpeechRecognition stops periodically after silence; restart while session & mic are active
      if (shouldRecognizeRef.current && networkRetryTimerRef.current === null) {
        try {
          lastProcessedResultIdxRef.current = -1;
          recognition.start();
        } catch {
          // Ignore restart race
        }
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch {
      recognitionRef.current = null;
    }
  }, [appendSpokenMessage, selectedLanguage, setInterimTranscript, setLastError, stopSpeechRecognition]);

  // Restart SpeechRecognition seamlessly only when user switches language while mic is active
  useEffect(() => {
    if (prevLanguageRef.current === selectedLanguage) return;
    prevLanguageRef.current = selectedLanguage;
    if (isSessionActive && isMicEnabled && shouldRecognizeRef.current) {
      startSpeechRecognition();
    }
  }, [isMicEnabled, isSessionActive, selectedLanguage, startSpeechRecognition]);

  const stopMeterLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setAudioLevel(0);
    latestMetricsRef.current = {
      level: 0,
      isVoiceActive: false,
      waveform: new Float32Array(128),
      frequencyBins: new Uint8Array(64),
    };
  }, [setAudioLevel]);

  const startMeterLoop = useCallback(() => {
    let lastUiSync = 0;
    const tick = (now: number) => {
      if (engineRef.current) {
        const metrics = engineRef.current.readMetrics();
        latestMetricsRef.current = metrics;
        const currentState = useAssistantStore.getState().state;
        if (metrics.isVoiceActive || currentState !== 'listening') {
          lastVoiceActivityAtRef.current = Date.now();
        }
        // Throttle React state updates to ~30fps for snappy orb response without 60fps overhead
        if (now - lastUiSync >= 32) {
          lastUiSync = now;
          setAudioLevel(metrics.level);
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [setAudioLevel]);

  const startSession = useCallback(async () => {
    if (startingRef.current) return;
    startingRef.current = true;
    const token = ++sessionTokenRef.current;
    clearStopVoiceRequest();
    setLastError(null);
    if (!supportStatus.mediaDevices || !supportStatus.audioContext) {
      setMicPermission('unsupported');
      setState('error');
      setLastError('This browser does not support Web Audio API microphone capture.');
      startingRef.current = false;
      return;
    }

    try {
      if (!engineRef.current) {
        engineRef.current = new BrowserAudioEngine();
      }
      // Start SpeechRecognition immediately in parallel so browser STT warms up without waiting for AudioContext
      if (isMicEnabled) {
        startSpeechRecognition();
      }
      await engineRef.current.startCapture(selectedMicId, {
        quietVoiceEnhancement,
        inputGainBoost,
        automaticGainControl,
        noiseSuppression,
        echoCancellation,
      });
      if (token !== sessionTokenRef.current) {
        stopSpeechRecognition();
        engineRef.current.stopCapture();
        return;
      }
      engineRef.current.setMuted(!isMicEnabled);
      lastVoiceActivityAtRef.current = Date.now();
      setMicPermission('granted');
      setSessionActive(true);
      setState(isMicEnabled ? 'listening' : 'ready');
      startMeterLoop();
      logActivity(
        'user_activity',
        'info',
        'User',
        'voice.session_started',
        'Started local browser microphone capture via Web Audio API'
      );
    } catch (err) {
      stopSpeechRecognition();
      const message =
        err instanceof Error ? err.message : 'Microphone permission was denied or unavailable.';
      setMicPermission('denied');
      setSessionActive(false);
      setState('error');
      setLastError(message);
      logActivity('system', 'error', 'AudioEngine', 'voice.mic_error', message);
    } finally {
      startingRef.current = false;
    }
  }, [
    automaticGainControl,
    clearStopVoiceRequest,
    echoCancellation,
    inputGainBoost,
    isMicEnabled,
    logActivity,
    noiseSuppression,
    quietVoiceEnhancement,
    selectedMicId,
    setLastError,
    setMicPermission,
    setSessionActive,
    setState,
    startMeterLoop,
    startSpeechRecognition,
    stopSpeechRecognition,
    supportStatus.audioContext,
    supportStatus.mediaDevices,
  ]);

  const stopSession = useCallback(() => {
    sessionTokenRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    stopSpeechRecognition();
    stopMeterLoop();
    if (engineRef.current) {
      engineRef.current.stopCapture();
    }
    setSessionActive(false);
    setState('ready');
    logActivity(
      'user_activity',
      'info',
      'User',
      'voice.session_stopped',
      'Stopped browser microphone capture'
    );
  }, [logActivity, setSessionActive, setState, stopMeterLoop, stopSpeechRecognition]);

  const toggleMic = useCallback(() => {
    const nextEnabled = !isMicEnabled;
    setMicEnabled(nextEnabled);
    if (engineRef.current) {
      engineRef.current.setMuted(!nextEnabled);
    }
    if (isSessionActive) {
      setState(nextEnabled ? 'listening' : 'ready');
      if (nextEnabled) {
        startSpeechRecognition();
      } else {
        stopSpeechRecognition();
      }
    }
  }, [
    isMicEnabled,
    isSessionActive,
    setMicEnabled,
    setState,
    startSpeechRecognition,
    stopSpeechRecognition,
  ]);

  const toggleSpeaker = useCallback(() => {
    const nextMuted = !isSpeakerMuted;
    if (nextMuted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakerMuted(nextMuted);
  }, [isSpeakerMuted, setSpeakerMuted]);

  const interrupt = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setInterimTranscript('');
    if (isSessionActive && isMicEnabled) {
      setState('listening');
    } else {
      setState('ready');
    }
    logActivity(
      'user_activity',
      'info',
      'User',
      'voice.interrupted',
      'Triggered voice interruption control'
    );
  }, [isMicEnabled, isSessionActive, logActivity, setInterimTranscript, setState]);

  const stopVoiceRequestedAt = useAssistantStore((s) => s.stopVoiceRequestedAt);
  const startVoiceRequestedAt = useAssistantStore((s) => s.startVoiceRequestedAt);

  useEffect(() => {
    if (stopVoiceRequestedAt > 0) {
      clearStopVoiceRequest();
      stopSession();
    }
  }, [clearStopVoiceRequest, stopSession, stopVoiceRequestedAt]);

  useEffect(() => {
    if (startVoiceRequestedAt > 0) {
      clearStartVoiceRequest();
      if (!isSessionActive) {
        void startSession();
      }
    }
  }, [clearStartVoiceRequest, isSessionActive, startSession, startVoiceRequestedAt]);

  useEffect(() => {
    if (!isSessionActive) return;
    lastVoiceActivityAtRef.current = Date.now();
    const timer = window.setInterval(() => {
      const currentState = useAssistantStore.getState().state;
      if (currentState !== 'listening') {
        lastVoiceActivityAtRef.current = Date.now();
        return;
      }
      if (Date.now() - lastVoiceActivityAtRef.current >= 10_000) {
        stopSession();
        logActivity(
          'system',
          'info',
          'VoiceAssistant',
          'voice.auto_stopped_silence',
          'Automatically stopped voice listening after 10 seconds of silence'
        );
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isSessionActive, logActivity, stopSession]);

  useEffect(() => {
    const tokenRef = sessionTokenRef;
    return () => {
      tokenRef.current += 1;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      stopSpeechRecognition();
      stopMeterLoop();
      engineRef.current?.stopCapture();
    };
  }, [stopMeterLoop, stopSpeechRecognition]);

  return {
    state,
    isSessionActive,
    isMicEnabled,
    isSpeakerMuted,
    micPermission,
    supportStatus,
    speechRecognitionSupported,
    latestMetricsRef,
    startSession,
    stopSession,
    toggleMic,
    toggleSpeaker,
    interrupt,
  };
}

export type VoiceSessionController = ReturnType<typeof useVoiceSession>;
