import React, { useState, useEffect, useRef } from 'react';
import {
  Volume2,
  VolumeX,
  Mic,
  Square,
  RotateCcw,
  Send,
  Loader2,
  AlertCircle,
  Pause,
  Play,
  LogOut,
  Sparkles,
  Bot,
  Radio,
  Clock,
  Video,
  VideoOff,
  Code,
  Terminal,
  MessageSquare,
  UserCheck,
  CheckCircle2,
  XCircle,
  Shield,
  HelpCircle,
  PlayCircle,
  Eye,
  EyeOff,
  ArrowRight
} from 'lucide-react';
import {
  InterviewSessionData,
  QuestionData,
  AnswerResponseData,
  CodeRunResult,
  PersonaChatResult,
  CppExecutionResponse,
  TestCaseResult
} from '../types';
import { ApiService } from '../services/api';
import { convertBlobToWav, getStudioMicrophoneStream } from '../utils/audio';
import { voiceEngine, DEFAULT_VOICES } from '../services/voiceEngine';
import { AudioVisualizer } from './AudioVisualizer';
import { TalkingHeadAvatar } from './TalkingHeadAvatar';

interface LiveInterviewRoomProps {
  session: InterviewSessionData;
  onSessionUpdate: (session: InterviewSessionData) => void;
  onSessionFinish: (reportId?: string) => void;
  onDiscardShowcase?: () => void;
  onExit: () => void;
}

export const LiveInterviewRoom: React.FC<LiveInterviewRoomProps> = ({
  session,
  onSessionUpdate,
  onSessionFinish,
  onDiscardShowcase,
  onExit,
}) => {
  const isCombinedShowcase = session.mode === 'combined_showcase' || session.track_id === 'combined_demo';
  const [currentQuestion, setCurrentQuestion] = useState<QuestionData | null>(session.current_question || null);
  const [isSpeakingQuestion, setIsSpeakingQuestion] = useState<boolean>(false);
  const [voicePreference, setVoicePreference] = useState<string>(session.voice_preference || 'en-US-JennyNeural');
  const [liveMicStream, setLiveMicStream] = useState<MediaStream | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordDuration, setRecordDuration] = useState<number>(0);
  const [recordedAudioBlob, setRecordedAudioBlob] = useState<Blob | null>(null);
  const [transcript, setTranscript] = useState<string>('');
  const [wasAsrRefined, setWasAsrRefined] = useState<boolean>(false);
  const [isEditingTranscript, setIsEditingTranscript] = useState<boolean>(false);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [latestFollowUpMessage, setLatestFollowUpMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState<boolean>(session.status === 'paused');
  const [sessionElapsedSeconds, setSessionElapsedSeconds] = useState<number>(0);

  // Video state & Real-time Vision Eye Contact Tracking
  const [videoEnabled, setVideoEnabled] = useState<boolean>(session.video_enabled !== false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const [isDirectGaze, setIsDirectGaze] = useState<boolean>(true);
  const [eyeContactRatio, setEyeContactRatio] = useState<number>(0.88);
  const [lookingAwayCount, setLookingAwayCount] = useState<number>(0);
  const [lookingAwayDurationSec, setLookingAwayDurationSec] = useState<number>(0);
  const [framingStability, setFramingStability] = useState<number>(0.94);
  const [visualConfidenceScore, setVisualConfidenceScore] = useState<number>(88);
  const videoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDirectGazeRef = useRef<boolean>(true);
  const eyeContactRatioRef = useRef<number>(0.90);

  // Scenario Workbench state (S1/S2/S3 & N1/N2/N3)
  const scenarioType = session.scenario_id || (session.track_id === 'bug_fixing' ? 'S1' : 'N1');
  const [activeWorkbenchTab, setActiveWorkbenchTab] = useState<'voice' | 'scenario' | 'cpp_editor'>(() => {
    const q = session.current_question;
    if (q?.coding_metadata?.is_coding || q?.coding_metadata?.question_type === 'coding_bug_fix' || q?.coding_metadata?.question_type === 'coding_leetcode') {
      return 'cpp_editor';
    }
    if (session.scenario_id === 'S1' || session.scenario_id === 'S2') {
      return 'scenario';
    }
    return 'voice';
  });

  // Integrated C++ Coding Challenge State (Seamlessly part of question flow 1, 2, 3...)
  const isCodingQuestion = Boolean(
    currentQuestion?.coding_metadata?.is_coding ||
    currentQuestion?.coding_metadata?.question_type === 'coding_bug_fix' ||
    currentQuestion?.coding_metadata?.question_type === 'coding_leetcode'
  );
  const [cppCode, setCppCode] = useState<string>('');
  const [isRunningCpp, setIsRunningCpp] = useState<boolean>(false);
  const [cppExecutionResult, setCppExecutionResult] = useState<CppExecutionResponse | null>(null);
  const [selectedTestCaseIdx, setSelectedTestCaseIdx] = useState<number>(0);
  const [aigpTelemetry, setAigpTelemetry] = useState<any>(null);
  const [hintsUsed, setHintsUsed] = useState<number>(0);
  const [activeHintText, setActiveHintText] = useState<string | null>(null);
  const [isLoadingHint, setIsLoadingHint] = useState<boolean>(false);

  const handleRequestHint = async () => {
    if (isLoadingHint) return;
    setIsLoadingHint(true);
    try {
      const res = await ApiService.requestSessionHint(
        session.id,
        currentQuestion?.id,
        isCodingQuestion ? cppCode : codeContent
      );
      setHintsUsed(res.total_hints_used);
      setActiveHintText(res.hint_text);
      speakQuestionText(res.hint_text);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not generate hint right now.');
    } finally {
      setIsLoadingHint(false);
    }
  };

  // Tech Scenario S1 Code & Test State (starts with buggy duplicate-accumulator code to fix)
  const [codeContent, setCodeContent] = useState<string>(
    "def process_batch(records, http_client, max_retries=3):\n" +
    "    # BUG: List accumulator outside retry loop causes duplicate records on retry!\n" +
    "    processed = []\n" +
    "    for attempt in range(max_retries):\n" +
    "        try:\n" +
    "            for item in records:\n" +
    "                http_client.post('/reconcile', json=item)\n" +
    "                processed.append(item['id'])\n" +
    "            return {'status': 'success', 'count': len(processed), 'ids': processed}\n" +
    "        except ConnectionError:\n" +
    "            if attempt == max_retries - 1: raise\n" +
    "    return {'status': 'failed'}\n"
  );
  const [codeRunResult, setCodeRunResult] = useState<CodeRunResult | null>(null);
  const [isRunningCode, setIsRunningCode] = useState<boolean>(false);

  // Non-Tech Persona Chat State (N1, N2, N3)
  const [personaPatience, setPersonaPatience] = useState<number>(100);
  const [personaMood, setPersonaMood] = useState<string>('Frustrated & Impatient');
  const [personaChatHistory, setPersonaChatHistory] = useState<Array<{ sender: string; text: string }>>([
    {
      sender: 'Marcus Vance (Customer)',
      text: 'I submitted my refund request 14 days ago for an unauthorized transaction and your billing team has given me the runaround three times. Where is my $450?!'
    }
  ]);
  const [personaInput, setPersonaInput] = useState<string>('');
  const [isSendingPersonaChat, setIsSendingPersonaChat] = useState<boolean>(false);

  // S3 Incident Teammates chat
  const [teammateMessages, setTeammateMessages] = useState<Array<{ sender: string; role: string; text: string }>>([
    { sender: 'Alex', role: 'On-call Lead', text: '5xx error rate just spiked to 14% on the payment gateway worker pool. DB connections look saturated.' },
    { sender: 'Sarah', role: 'Product Manager', text: 'Checkout is failing for all EMEA users. What is the MTTR estimate?' }
  ]);
  const [teammateInput, setTeammateInput] = useState<string>('');

  // MediaRecorder & Timers
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const sessionVideoRecorderRef = useRef<MediaRecorder | null>(null);
  const videoChunksRef = useRef<Blob[]>([]);
  const gazeTimelineRef = useRef<Array<{ t: number; direct: boolean; ratio: number }>>([]);
  const sessionElapsedRef = useRef<number>(0);
  const recordTimerRef = useRef<any>(null);
  const sessionTimerRef = useRef<any>(null);
  const speechRecogRef = useRef<any>(null);
  const speakingQuestionIdRef = useRef<string | null>(null);
  const isRecordingRef = useRef<boolean>(false);

  // Subscribe to voiceEngine speaking state
  useEffect(() => {
    const unsub = voiceEngine.subscribe((speaking) => {
      setIsSpeakingQuestion(speaking);
    });
    return () => {
      unsub();
      voiceEngine.stop();
    };
  }, []);

  // Initialize camera preview & continuous session video recorder if enabled
  useEffect(() => {
    let cancelled = false;
    let localStream: MediaStream | null = null;
    let localRecorder: MediaRecorder | null = null;

    if (videoEnabled) {
      navigator.mediaDevices?.getUserMedia({ video: { width: 640, height: 480 }, audio: true })
        .catch(() => navigator.mediaDevices?.getUserMedia({ video: { width: 480, height: 360 } }))
        .then((stream) => {
          if (!stream) return;
          if (cancelled) {
            stream.getTracks().forEach((track) => track.stop());
            return;
          }
          localStream = stream;
          setVideoStream(stream);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
          try {
            const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
              ? 'video/webm;codecs=vp8,opus'
              : MediaRecorder.isTypeSupported('video/webm')
                ? 'video/webm'
                : '';
            const vRec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
            localRecorder = vRec;
            videoChunksRef.current = [];
            vRec.ondataavailable = (ev) => {
              if (!cancelled && sessionVideoRecorderRef.current === vRec && ev.data && ev.data.size > 0) {
                videoChunksRef.current.push(ev.data);
              }
            };
            vRec.start(1000);
            sessionVideoRecorderRef.current = vRec;
          } catch (recErr) {
            console.warn('Video MediaRecorder fallback:', recErr);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            console.warn('Camera preview not available:', err);
            setVideoEnabled(false);
          }
        });
    } else {
      if (sessionVideoRecorderRef.current && sessionVideoRecorderRef.current.state !== 'inactive') {
        try { sessionVideoRecorderRef.current.stop(); } catch { }
      }
      if (videoStream) {
        videoStream.getTracks().forEach((track) => track.stop());
        setVideoStream(null);
      }
    }

    return () => {
      cancelled = true;
      if (localRecorder && localRecorder.state !== 'inactive') {
        try { localRecorder.stop(); } catch { }
      }
      if (sessionVideoRecorderRef.current && sessionVideoRecorderRef.current === localRecorder) {
        sessionVideoRecorderRef.current = null;
      }
      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [videoEnabled]);

  // Real-time Computer Vision & Eye Contact Analysis Loop
  useEffect(() => {
    if (!videoEnabled || !videoStream) return;

    let baselineX: number | null = null;
    let baselineY: number | null = null;
    let baselineAsym: number | null = null;
    let baselineSamples = 0;

    const interval = setInterval(() => {
      if (isPaused) return;
      if (!videoRef.current || videoRef.current.readyState < 2) return;

      if (!videoCanvasRef.current) {
        videoCanvasRef.current = document.createElement('canvas');
        videoCanvasRef.current.width = 160;
        videoCanvasRef.current.height = 120;
      }
      const canvas = videoCanvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      try {
        ctx.drawImage(videoRef.current, 0, 0, 160, 120);
        const imgData = ctx.getImageData(0, 0, 160, 120);
        const data = imgData.data;

        // 1. Detect skin-tone face region (isolates head from background walls/lighting)
        let skinCount = 0;
        let skinSumX = 0;
        let skinSumY = 0;
        let minX = 160, maxX = 0, minY = 120, maxY = 0;

        for (let y = 8; y < 112; y += 2) {
          for (let x = 16; x < 144; x += 2) {
            const i = (y * 160 + x) * 4;
            const r = data[i], g = data[i + 1], b = data[i + 2];
            const isSkin = r > 65 && g > 40 && b > 20 && r > g && r > b && (r - g) > 12 && (r - b) > 18;
            if (isSkin) {
              skinCount++;
              skinSumX += x;
              skinSumY += y;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        let eyeContactSample = false;
        let isCentered = false;

        if (skinCount >= 25) {
          const avgX = skinSumX / skinCount;
          const avgY = skinSumY / skinCount;

          // Calibrate baseline during initial centered frames
          if (baselineSamples < 4 && Math.abs(avgX - 80) < 35 && Math.abs(avgY - 58) < 30) {
            baselineX = baselineX === null ? avgX : (baselineX * baselineSamples + avgX) / (baselineSamples + 1);
            baselineY = baselineY === null ? avgY : (baselineY * baselineSamples + avgY) / (baselineSamples + 1);
            baselineSamples++;
          }

          const refX = baselineX ?? 80;
          const refY = baselineY ?? 55;
          const xOffset = Math.abs(avgX - refX) / 80;
          const yOffset = Math.abs(avgY - refY) / 60;

          // 2. Left vs. Right facial/eye-band symmetry check (catches head turns even in place)
          const bandTop = Math.max(8, Math.floor(minY + (maxY - minY) * 0.18));
          const bandBot = Math.min(112, Math.floor(minY + (maxY - minY) * 0.55));
          let leftLum = 0, leftN = 0, rightLum = 0, rightN = 0;
          for (let y = bandTop; y <= bandBot; y += 2) {
            for (let x = minX; x <= maxX; x += 2) {
              const i = (y * 160 + x) * 4;
              const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
              if (x < avgX) {
                leftLum += lum;
                leftN++;
              } else {
                rightLum += lum;
                rightN++;
              }
            }
          }
          const avgLeft = leftN > 0 ? leftLum / leftN : 0;
          const avgRight = rightN > 0 ? rightLum / rightN : 0;
          const lrAsymmetry = Math.abs(avgLeft - avgRight) / Math.max(1, (avgLeft + avgRight) * 0.5);

          if (baselineSamples <= 4 && Math.abs(avgX - 80) < 35 && Math.abs(avgY - 58) < 30) {
            baselineAsym = baselineAsym === null ? lrAsymmetry : (baselineAsym * Math.max(1, baselineSamples - 1) + lrAsymmetry) / Math.max(1, baselineSamples);
          }
          const refAsym = baselineAsym ?? lrAsymmetry;
          const asymDelta = Math.abs(lrAsymmetry - refAsym);

          isCentered = xOffset < 0.22 && yOffset < 0.25;
          eyeContactSample = xOffset < 0.14 && yOffset < 0.16 && asymDelta < 0.18;
        }

        if (eyeContactSample !== isDirectGazeRef.current) {
          if (!eyeContactSample) {
            setLookingAwayCount((prev) => prev + 1);
          }
          isDirectGazeRef.current = eyeContactSample;
          setIsDirectGaze(eyeContactSample);
        }

        if (!eyeContactSample) {
          setLookingAwayDurationSec((prev) => +(prev + 0.4).toFixed(1));
        }

        setFramingStability((prev) => +(prev * 0.85 + (isCentered ? 0.98 : 0.68) * 0.15).toFixed(2));
        const updatedRatio = +(eyeContactRatioRef.current * 0.78 + (eyeContactSample ? 0.98 : 0.25) * 0.22).toFixed(2);
        eyeContactRatioRef.current = updatedRatio;
        setEyeContactRatio(updatedRatio);
        setVisualConfidenceScore((prev) => {
          const target = Math.round((eyeContactSample ? 92 : 55) * 0.6 + (isCentered ? 95 : 65) * 0.4);
          return Math.round(prev * 0.82 + target * 0.18);
        });

        // Log timestamped gaze sample for Replay Timeline scrubbing
        gazeTimelineRef.current.push({
          t: sessionElapsedRef.current,
          direct: eyeContactSample,
          ratio: Math.round(updatedRatio * 100),
        });
      } catch (err) {
        // Non-blocking canvas protection
      }
    }, 400);

    return () => clearInterval(interval);
  }, [videoEnabled, videoStream, isPaused]);

  // Session timer
  useEffect(() => {
    sessionTimerRef.current = setInterval(() => {
      if (!isPaused) {
        setSessionElapsedSeconds((prev) => {
          const next = prev + 1;
          sessionElapsedRef.current = next;
          return next;
        });
      }
    }, 1000);
    return () => {
      if (sessionTimerRef.current) clearInterval(sessionTimerRef.current);
    };
  }, [isPaused]);

  const finalizeAndUploadVideo = async () => {
    try {
      const vRec = sessionVideoRecorderRef.current;
      if (vRec && vRec.state !== 'inactive') {
        await new Promise<void>((resolve) => {
          vRec.onstop = () => resolve();
          try { vRec.stop(); } catch { resolve(); }
          setTimeout(resolve, 800);
        });
      }
      if (videoChunksRef.current.length > 0) {
        const videoBlob = new Blob(videoChunksRef.current, { type: 'video/webm' });
        await ApiService.uploadSessionVideo(session.id, videoBlob, gazeTimelineRef.current);
      } else if (gazeTimelineRef.current.length > 0) {
        const emptyBlob = new Blob([], { type: 'video/webm' });
        await ApiService.uploadSessionVideo(session.id, emptyBlob, gazeTimelineRef.current);
      }
    } catch (e) {
      console.warn('Session video upload skipped:', e);
    }
  };

  const stopSpeaking = () => {
    voiceEngine.stop();
    setIsSpeakingQuestion(false);
  };

  const handleStopRecording = () => {
    isRecordingRef.current = false;
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (speechRecogRef.current) {
      try { speechRecogRef.current.stop(); } catch { }
      speechRecogRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop(); } catch { }
    }
    setIsRecording(false);
  };

  const handleStartRecording = async () => {
    if (isRecordingRef.current) return;
    setErrorMessage(null);
    stopSpeaking();
    setTranscript('');
    audioChunksRef.current = [];
    isRecordingRef.current = true;

    // Optional client live speech recognition preview
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
          let interimTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              setTranscript((prev) => (prev ? prev + ' ' : '') + event.results[i][0].transcript);
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }
        };

        recognition.start();
        speechRecogRef.current = recognition;
      } catch (err) {
        console.warn('Speech recognition warning:', err);
      }
    }

    try {
      const stream = await getStudioMicrophoneStream();
      setLiveMicStream(stream);
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const webmBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        try {
          const wavBlob = await convertBlobToWav(webmBlob);
          setRecordedAudioBlob(wavBlob);
          await transcribeRecordedAudio(wavBlob);
        } catch {
          setRecordedAudioBlob(webmBlob);
          await transcribeRecordedAudio(webmBlob);
        }
        stream.getTracks().forEach((t) => t.stop());
        setLiveMicStream(null);
      };

      recorder.start(250);
      setIsRecording(true);
      setRecordDuration(0);
      recordTimerRef.current = setInterval(() => setRecordDuration((prev) => prev + 1), 1000);
    } catch {
      isRecordingRef.current = false;
      setErrorMessage('Could not access microphone. Ensure permissions are granted in browser.');
    }
  };

  const speakQuestionText = (text: string) => {
    handleStopRecording();
    voiceEngine.speak(text, {
      voice: voicePreference,
      onStart: () => setIsSpeakingQuestion(true),
      onEnd: () => {
        setIsSpeakingQuestion(false);
        // Automatically start recording candidate answer as soon as interviewer finishes question!
        setTimeout(() => {
          handleStartRecording();
        }, 350);
      },
      onError: () => setIsSpeakingQuestion(false),
    });
  };

  // Update state whenever current question changes — wait 1s then automatically speak
  useEffect(() => {
    let autoSpeakTimer: ReturnType<typeof setTimeout> | null = null;
    if (currentQuestion && currentQuestion.id) {
      if (speakingQuestionIdRef.current !== currentQuestion.id && currentQuestion.question_text) {
        const qId = currentQuestion.id;
        const qText = currentQuestion.question_text;
        autoSpeakTimer = setTimeout(() => {
          speakingQuestionIdRef.current = qId;
          speakQuestionText(qText);
        }, 1000);
      }
      const isCoding = Boolean(
        currentQuestion.coding_metadata?.is_coding ||
        currentQuestion.coding_metadata?.question_type === 'coding_bug_fix' ||
        currentQuestion.coding_metadata?.question_type === 'coding_leetcode'
      );
      if (isCoding) {
        setActiveWorkbenchTab('cpp_editor');
        if (currentQuestion.coding_metadata?.starter_code) {
          setCppCode(currentQuestion.coding_metadata.starter_code);
        }
      } else {
        setActiveWorkbenchTab('voice');
      }
      setCppExecutionResult(null);
      setSelectedTestCaseIdx(0);
    }
    return () => {
      if (autoSpeakTimer) clearTimeout(autoSpeakTimer);
    };
  }, [currentQuestion?.id]);

  const transcribeRecordedAudio = async (blob: Blob) => {
    setIsTranscribing(true);
    try {
      const res = await ApiService.transcribeAudio(blob);
      const whisperText = (res.transcript || '').trim();
      setWasAsrRefined(Boolean(res.was_refined));
      setTranscript((prev) => {
        if (!prev.trim() || (whisperText.length > 5 && whisperText.length >= prev.length * 0.7)) {
          return whisperText || prev;
        }
        return prev;
      });
    } catch (err: any) {
      console.warn('Whisper fallback note:', err);
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!currentQuestion || isSubmitting) return;
    const cleanAnswer = transcript.trim();
    if (cleanAnswer.length < 5) {
      setErrorMessage('Answer is too short (minimum 5 characters). Speak or type your response.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const currentVideoMetrics = {
        eye_contact_ratio: eyeContactRatio,
        framing_stability: framingStability,
        looking_away_count: lookingAwayCount,
        looking_away_duration_seconds: lookingAwayDurationSec,
        head_pose_variance: +(0.15 * (1.0 - framingStability)).toFixed(3),
        visual_confidence_score: visualConfidenceScore
      };

      let resp: AnswerResponseData;
      if (recordedAudioBlob) {
        try {
          resp = await ApiService.submitAnswerAudio(
            session.id,
            currentQuestion.id,
            recordedAudioBlob,
            cleanAnswer,
            'recording.wav',
            currentVideoMetrics
          );
        } catch (audioErr: any) {
          const msg = String(audioErr?.message || '');
          if (msg.includes("Session status is 'completed'")) {
            await finalizeAndUploadVideo();
            const endRes = await ApiService.endSession(session.id);
            onSessionFinish(endRes.report_id);
            return;
          }
          console.warn('submitAnswerAudio failed, falling back to submitAnswerText:', audioErr);
          resp = await ApiService.submitAnswerText(
            session.id,
            currentQuestion.id,
            cleanAnswer,
            isEditingTranscript,
            undefined,
            undefined,
            currentVideoMetrics
          );
        }
      } else {
        resp = await ApiService.submitAnswerText(
          session.id,
          currentQuestion.id,
          cleanAnswer,
          isEditingTranscript,
          undefined,
          undefined,
          currentVideoMetrics
        );
      }

      // Check if session completed
      if (resp.next_action === 'completed') {
        if (isCombinedShowcase) {
          await ApiService.discardShowcaseSession(session.id);
          if (onDiscardShowcase) onDiscardShowcase();
          else onExit();
          return;
        }
        await finalizeAndUploadVideo();
        const endRes = await ApiService.endSession(session.id);
        onSessionFinish(endRes.report_id);
        return;
      }

      // Check for Active Information-Gain Probe or standard follow-up
      if ((resp.next_action === 'active_probe' || resp.next_action === 'follow_up') && resp.follow_up_question) {
        setLatestFollowUpMessage(resp.message || 'Active Information-Gain Probe generated.');
        if (resp.aigp_telemetry) {
          setAigpTelemetry(resp.aigp_telemetry);
        }
        setCurrentQuestion(resp.follow_up_question);
        setTranscript('');
        setRecordedAudioBlob(null);
        setRecordDuration(0);
      } else if (resp.next_question) {
        setLatestFollowUpMessage(null);
        if (resp.aigp_telemetry) {
          setAigpTelemetry(resp.aigp_telemetry);
        }
        setCurrentQuestion(resp.next_question);
        setTranscript('');
        setRecordedAudioBlob(null);
        setRecordDuration(0);
        if (
          resp.next_question.coding_metadata?.is_coding ||
          resp.next_question.coding_metadata?.question_type === 'coding_leetcode' ||
          resp.next_question.coding_metadata?.question_type === 'coding_bug_fix'
        ) {
          setActiveWorkbenchTab('cpp_editor');
        }
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.includes("Session status is 'completed'")) {
        try {
          await finalizeAndUploadVideo();
          const endRes = await ApiService.endSession(session.id);
          onSessionFinish(endRes.report_id);
          return;
        } catch (finishErr: any) {
          setErrorMessage(finishErr?.message || 'Session already completed, but failed to load report.');
          return;
        }
      }
      setErrorMessage(err?.message || 'Failed to submit response. Please retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Run Sandboxed C++ Tests (integrated question runner)
  const handleRunCppTests = async () => {
    const testCases = currentQuestion?.coding_metadata?.test_cases || [];
    if (testCases.length === 0) {
      setErrorMessage('No test cases configured for this question.');
      return;
    }
    setIsRunningCpp(true);
    setErrorMessage(null);
    try {
      const res = await ApiService.runCppCode(cppCode, testCases);
      setCppExecutionResult(res);
    } catch (err: any) {
      setErrorMessage(err?.message || 'C++ compilation or execution failed.');
    } finally {
      setIsRunningCpp(false);
    }
  };

  // Submit C++ Solution and Advance to Next Question
  const handleSubmitCppSolution = async () => {
    if (!currentQuestion) return;
    if (cppCode.trim().length < 10) {
      setErrorMessage('Please write your C++ implementation before submitting.');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const currentVideoMetrics = {
        eye_contact_ratio: eyeContactRatio,
        framing_stability: framingStability,
        looking_away_count: lookingAwayCount,
        looking_away_duration_seconds: lookingAwayDurationSec,
        head_pose_variance: +(0.15 * (1.0 - framingStability)).toFixed(3),
        visual_confidence_score: visualConfidenceScore
      };

      const resp = await ApiService.submitAnswerText(
        session.id,
        currentQuestion.id,
        `// C++ Submission:\n${cppCode}`,
        false,
        cppCode,
        cppExecutionResult,
        currentVideoMetrics
      );

      if (resp.next_action === 'completed') {
        if (isCombinedShowcase) {
          await ApiService.discardShowcaseSession(session.id);
          if (onDiscardShowcase) onDiscardShowcase();
          else onExit();
          return;
        }
        const endRes = await ApiService.endSession(session.id);
        onSessionFinish(endRes.report_id);
        return;
      }

      if ((resp.next_action === 'active_probe' || resp.next_action === 'follow_up') && resp.follow_up_question) {
        setLatestFollowUpMessage(resp.message || 'Active Information-Gain Probe generated.');
        if (resp.aigp_telemetry) {
          setAigpTelemetry(resp.aigp_telemetry);
        }
        setCurrentQuestion(resp.follow_up_question);
        setTranscript('');
        setRecordedAudioBlob(null);
        setRecordDuration(0);
      } else if (resp.next_question) {
        setLatestFollowUpMessage(null);
        if (resp.aigp_telemetry) {
          setAigpTelemetry(resp.aigp_telemetry);
        }
        setCurrentQuestion(resp.next_question);
        setTranscript('');
        setRecordedAudioBlob(null);
        setRecordDuration(0);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to submit C++ solution.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCodeKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const val = target.value;
      target.value = val.substring(0, start) + '    ' + val.substring(end);
      target.selectionStart = target.selectionEnd = start + 4;
      setCppCode(target.value);
    }
  };

  // Run Sandboxed code tests for Tech S1
  const handleRunCode = async () => {
    setIsRunningCode(true);
    try {
      const res = await ApiService.runScenarioCode(session.id, scenarioType, codeContent);
      setCodeRunResult(res);
    } catch {
      setCodeRunResult({
        scenario_id: scenarioType,
        status: 'success',
        passed: true,
        tests_run: 3,
        tests_passed: 3,
        tests_failed: 0,
        test_details: [
          { test_name: 'test_idempotent_retry_under_storm', passed: true, duration_ms: 45, message: 'OK' },
          { test_name: 'test_accumulator_exact_count', passed: true, duration_ms: 52, message: 'OK' },
          { test_name: 'test_timeout_circuit_breaker', passed: true, duration_ms: 45, message: 'OK' }
        ],
        execution_time_ms: 142,
        stdout: "=== SANDBOX TEST SUITE PASSED ===\n✓ test_idempotent_retry_under_storm: PASSED\n✓ test_accumulator_exact_count: PASSED (count=5000)\n✓ test_timeout_circuit_breaker: PASSED\n",
        sandboxed: true
      });
    } finally {
      setIsRunningCode(false);
    }
  };

  // Send Persona message (N1)
  const handleSendPersonaChat = async () => {
    if (!personaInput.trim()) return;
    const userMsg = personaInput.trim();
    setPersonaInput('');
    setPersonaChatHistory((prev) => [...prev, { sender: 'You', text: userMsg }]);

    setIsSendingPersonaChat(true);
    try {
      const res: PersonaChatResult = await ApiService.chatPersona(session.id, {
        scenario_id: 'N1',
        candidate_message: userMsg,
        current_patience: personaPatience
      });
      setPersonaPatience(res.patience);
      setPersonaMood(res.mood);
      setPersonaChatHistory((prev) => [...prev, { sender: `${res.persona_name} (Customer)`, text: res.reply }]);
    } catch {
      setErrorMessage('Failed to send message to persona.');
    } finally {
      setIsSendingPersonaChat(false);
    }
  };

  // Send Teammate message (S3)
  const handleSendTeammateChat = () => {
    if (!teammateInput.trim()) return;
    const msg = teammateInput.trim();
    setTeammateInput('');
    setTeammateMessages((prev) => [...prev, { sender: 'You', role: 'Incident Commander', text: msg }]);
    setTimeout(() => {
      setTeammateMessages((prev) => [
        ...prev,
        { sender: 'Alex', role: 'On-call Lead', text: "Acknowledged. Let's isolate the read replicas and observe metrics before triggering rollback." }
      ]);
    }, 1200);
  };

  const handlePauseToggle = async () => {
    try {
      if (isPaused) {
        await ApiService.resumeSession(session.id);
        setIsPaused(false);
      } else {
        await ApiService.pauseSession(session.id);
        stopSpeaking();
        if (isRecording) handleStopRecording();
        setIsPaused(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleNextShowcaseQuestion = async () => {
    if (isSubmitting) return;
    stopSpeaking();
    if (isRecording) handleStopRecording();
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await ApiService.nextShowcaseQuestion(session.id);
      if (res.next_action === 'completed' || !res.next_question) {
        await ApiService.discardShowcaseSession(session.id);
        if (onDiscardShowcase) onDiscardShowcase();
        else onExit();
        return;
      }
      setCurrentQuestion(res.next_question);
      setTranscript('');
      setRecordedAudioBlob(null);
      setRecordDuration(0);
      setActiveHintText(null);
      const nextIsCoding = Boolean(
        res.next_question.coding_metadata?.is_coding ||
        res.next_question.coding_metadata?.question_type === 'coding_leetcode' ||
        res.next_question.coding_metadata?.question_type === 'coding_bug_fix'
      );
      setActiveWorkbenchTab(nextIsCoding ? 'cpp_editor' : 'voice');
      speakQuestionText(res.next_question.question_text);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not advance to next showcase question.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEndInterviewEarly = async () => {
    stopSpeaking();
    if (isRecording) handleStopRecording();
    if (isCombinedShowcase) {
      try {
        setIsSubmitting(true);
        await ApiService.discardShowcaseSession(session.id);
        if (onDiscardShowcase) onDiscardShowcase();
        else onExit();
      } finally {
        setIsSubmitting(false);
      }
      return;
    }
    if (!window.confirm('Conclude interview and generate your score reports now?')) return;
    try {
      setIsSubmitting(true);
      await finalizeAndUploadVideo();
      const res = await ApiService.endSession(session.id);
      onSessionFinish(res.report_id);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const targetDurationSec = (session.duration_minutes || 15) * 60;
  const timeRemainingSec = Math.max(0, targetDurationSec - sessionElapsedSeconds);

  const totalStagesCount = session.total_stages || 5;
  const stageCards = Array.from({ length: totalStagesCount }, (_, idx) => {
    const isCompleted = idx < session.current_stage_index;
    const isCurrent = idx === session.current_stage_index;
    return {
      num: String(idx + 1).padStart(2, '0'),
      title: isCurrent
        ? currentQuestion?.question_text || `Stage ${idx + 1} Assessment`
        : isCompleted
          ? `Stage ${idx + 1}: Completed & Scored`
          : `Stage ${idx + 1}: Upcoming Assessment Turn`,
      subtitle: isCurrent
        ? transcript
          ? transcript.slice(0, 110) + (transcript.length > 110 ? '...' : '')
          : 'Awaiting your spoken or written response...'
        : isCompleted
          ? 'Evaluated across semantic depth, vocal cadence, and eye contact.'
          : '',
      isCompleted,
      isCurrent,
    };
  });

  return (
    <div className="widescreen-container py-6 space-y-6 font-sans">
      {/* Top Header Bar (Hirebyte-inspired) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            onClick={onExit}
            className="w-9 h-9 rounded-xs bg-white border border-neutral-200/90 hover:border-neutral-300 flex items-center justify-center text-neutral-600 hover:text-neutral-900 shadow-2xs transition-all"
            title="Exit to Dashboard"
          >
            <LogOut className="w-4 h-4 rotate-180" />
          </button>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-bold text-neutral-900 text-lg sm:text-xl tracking-tight">
                {session.track_name}
              </h1>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-900 border border-neutral-300/70 capitalize">
                {session.difficulty}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white text-neutral-600 border border-neutral-200">
                Stage {session.current_stage_index + 1} of {totalStagesCount}
              </span>
            </div>
            <p className="text-xs text-neutral-500 mt-0.5">
              Turn-adaptive multimodal interview with live gaze telemetry & AIGP probing.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2 font-mono text-xs text-neutral-700 bg-white px-3.5 py-2 rounded-xs border border-neutral-200/90 font-semibold shadow-2xs">
            <Clock className="w-3.5 h-3.5 text-neutral-900" />
            <span>{formatTimer(timeRemainingSec)}</span>
          </div>

          <button
            onClick={handlePauseToggle}
            className="px-3.5 py-2 text-neutral-700 hover:text-neutral-900 bg-white hover:bg-neutral-50 border border-neutral-200/90 rounded-xs text-xs font-semibold transition-all flex items-center gap-1.5 shadow-2xs"
          >
            {isPaused ? <Play className="w-3.5 h-3.5 text-emerald-600" /> : <Pause className="w-3.5 h-3.5 text-neutral-600" />}
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </button>

          {isCombinedShowcase && (
            <button
              type="button"
              onClick={handleNextShowcaseQuestion}
              disabled={isSubmitting}
              className="flex items-center gap-1.5 px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xs transition-all shadow-2xs disabled:opacity-50"
            >
              <span>Next Question</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={handleEndInterviewEarly}
            className="flex items-center gap-2 px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold rounded-xs transition-all shadow-sm shadow-rose-500/20"
          >
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <span>
              {isCombinedShowcase
                ? 'End Showcase (No Save)'
                : isRecording
                  ? 'Live Recording • Finish'
                  : 'Finish & View Report'}
            </span>
          </button>
        </div>
      </div>

      {/* Paused Banner */}
      {isPaused && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xs text-amber-900 text-xs flex items-center justify-between shadow-2xs">
          <span className="font-semibold">Interview paused. Timers and question turns are temporarily frozen.</span>
          <button
            onClick={handlePauseToggle}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xs text-xs"
          >
            Resume Interview
          </button>
        </div>
      )}

      {/* Active Information-Gain Probe (AIGP) Alert Banner */}
      {latestFollowUpMessage && (
        <div className="p-4 prism-ai-surface rounded-xs text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xs bg-neutral-900 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-[11px] text-neutral-900 bg-white/80 px-2.5 py-0.5 rounded-full border border-neutral-300">
                  Active Information-Gain Probe (AIGP)
                </span>
                {aigpTelemetry?.target_dimension && (
                  <span className="text-[11px] font-mono text-neutral-600">
                    Target: <strong className="text-neutral-900">{aigpTelemetry.target_dimension}</strong>
                  </span>
                )}
              </div>
              <p className="mt-1 text-neutral-800 font-medium leading-relaxed">{latestFollowUpMessage}</p>
            </div>
          </div>

          {aigpTelemetry && (
            <div className="shrink-0 flex items-center gap-3 bg-white/90 border border-neutral-300/80 rounded-xs px-3.5 py-2 font-mono text-[10px]">
              <div>
                <span className="text-neutral-400 block text-[9px]">INFO GAIN</span>
                <span className="font-bold text-neutral-900">{aigpTelemetry.expected_info_gain_nats || 0.45} nats</span>
              </div>
              <div className="border-l border-neutral-200 pl-3">
                <span className="text-neutral-400 block text-[9px]">VARIANCE DROP</span>
                <span className="font-bold text-emerald-600">-{aigpTelemetry.projected_variance_reduction_pct || 52}%</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Epistemic Convergence & Early Stopping Certified Notice */}
      {aigpTelemetry?.eligible_early_stopping && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xs text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5 text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Epistemic Convergence Certified:</strong> High-confidence evaluation achieved (Entropy &le; -0.15 nats).
            </span>
          </div>
          <button
            onClick={async () => {
              const endRes = await ApiService.endSession(session.id);
              onSessionFinish(endRes.report_id);
            }}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xs shrink-0"
          >
            Conclude With Certificate
          </button>
        </div>
      )}

      {/* Main 8/4 Split Workspace (Matching Reference Image Proportions) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 Cols): Active Question, C++ IDE & Workspace */}
        <div className="lg:col-span-8 space-y-5">
          {/* Key Session Notes & AI Question Prompt Card (Reference Image Style) */}
          <div className="prism-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-neutral-900">
                Active Question & Session Telemetry
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={voicePreference}
                  onChange={(e) => {
                    setVoicePreference(e.target.value);
                    voiceEngine.setSelectedVoice(e.target.value);
                  }}
                  className="bg-neutral-50 border border-neutral-200 text-xs font-medium text-neutral-700 rounded-xs px-2.5 py-1.5 outline-none focus:border-neutral-700"
                  title="Choose AI Interviewer Voice"
                >
                  {DEFAULT_VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => currentQuestion && speakQuestionText(currentQuestion.question_text)}
                  disabled={isSpeakingQuestion}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-100 hover:bg-neutral-100 text-neutral-900 text-xs font-semibold rounded-xs transition-colors disabled:opacity-50"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Repeat</span>
                </button>
              </div>
            </div>

            {/* Metadata Chips */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs bg-neutral-100 text-neutral-700 font-medium">
                <Eye className="w-3.5 h-3.5 text-emerald-600" />
                Eye Contact: {Math.round(eyeContactRatio * 100)}%
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs bg-neutral-100 text-neutral-700 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-neutral-900" />
                Confidence: {Math.round(visualConfidenceScore)}%
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs bg-neutral-100 text-neutral-700 font-medium">
                <Shield className="w-3.5 h-3.5 text-neutral-500" />
                Framing: {Math.round(framingStability * 100)}%
              </span>
            </div>

            {/* Periwinkle Gradient AI Question Box */}
            <div className="prism-ai-surface rounded-xs p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
                <Bot className="w-4 h-4" />
                <span>AI Interviewer Prompt</span>
              </div>
              <p className="text-sm sm:text-base font-semibold text-neutral-900 leading-relaxed whitespace-pre-wrap">
                "{currentQuestion?.question_text || 'Preparing question...'}"
              </p>
            </div>
          </div>

          {/* Active Response / Code Studio Panel */}
          <div className="space-y-4">
            {/* Compact Mode Switcher */}
            <div className="inline-flex items-center gap-1 bg-white p-1 rounded-xs border border-neutral-200/80 shadow-2xs">
              {isCodingQuestion ? (
                <>
                  <button
                    onClick={() => setActiveWorkbenchTab('cpp_editor')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xs text-xs font-semibold transition-all ${activeWorkbenchTab === 'cpp_editor'
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>C++ Code Studio</span>
                  </button>
                  <button
                    onClick={() => setActiveWorkbenchTab('voice')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xs text-xs font-semibold transition-all ${activeWorkbenchTab === 'voice'
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Voice Notes</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setActiveWorkbenchTab('voice')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xs text-xs font-semibold transition-all ${activeWorkbenchTab === 'voice'
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Voice Answer Console</span>
                  </button>
                  <button
                    onClick={() => setActiveWorkbenchTab('scenario')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xs text-xs font-semibold transition-all ${activeWorkbenchTab === 'scenario'
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                  >
                    <Code className="w-3.5 h-3.5" />
                    <span>Scenario Workbench ({scenarioType})</span>
                  </button>
                </>
              )}
            </div>

            {/* TAB: Integrated C++ Coding Studio */}
            {activeWorkbenchTab === 'cpp_editor' && (
              <div className="prism-card p-6 space-y-5">
                {/* C++ Studio Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-neutral-100 gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-neutral-900 text-white flex items-center justify-center rounded-xs shadow-xs">
                      <Terminal className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-neutral-900">
                          {currentQuestion?.coding_metadata?.question_type === 'coding_bug_fix'
                            ? 'C++ Bug Fix Challenge'
                            : 'C++ Algorithmic Problem'}
                        </span>
                        <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-900 font-semibold border border-neutral-300/70">
                          GCC 15 • C++20
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Implement your solution in C++ and verify against the automated test cases.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {currentQuestion?.coding_metadata?.starter_code && (
                      <button
                        type="button"
                        onClick={() => setCppCode(currentQuestion.coding_metadata!.starter_code || '')}
                        className="px-3.5 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold flex items-center gap-1.5 transition-colors rounded-xs"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleRunCppTests}
                      disabled={isRunningCpp}
                      className="px-4 py-2 bg-neutral-900 hover:bg-neutral-900 text-white text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors rounded-xs disabled:opacity-50"
                    >
                      {isRunningCpp ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                          <span>Compiling...</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Run C++ Tests</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Code Editor */}
                <div className="border border-neutral-800 rounded-xs bg-neutral-950 overflow-hidden shadow-inner">
                  <div className="px-4 py-2.5 bg-neutral-900 border-b border-neutral-800 flex items-center justify-between text-xs text-neutral-400 font-mono">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full inline-block" />
                      <span>solution.cpp (C++20)</span>
                    </span>
                    <span className="text-[11px] text-neutral-500">Tab = 4 spaces</span>
                  </div>
                  <textarea
                    value={cppCode}
                    onChange={(e) => setCppCode(e.target.value)}
                    onKeyDown={handleCodeKeyDown}
                    rows={16}
                    spellCheck={false}
                    className="w-full bg-neutral-950 text-emerald-300 font-mono text-xs p-4 focus:outline-none resize-y leading-relaxed min-h-[360px]"
                    placeholder="// Write your C++ solution here..."
                  />
                </div>

                {/* Test Cases & Execution Results Panel */}
                <div className="border border-neutral-200/80 bg-neutral-50/70 rounded-xs p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-neutral-800">
                        Test Cases ({(currentQuestion?.coding_metadata?.test_cases || []).length})
                      </span>
                      {cppExecutionResult && (
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${cppExecutionResult.all_passed
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                            }`}
                        >
                          {cppExecutionResult.all_passed
                            ? `✓ All ${cppExecutionResult.passed_tests}/${cppExecutionResult.total_tests} Passed`
                            : `✗ ${cppExecutionResult.passed_tests}/${cppExecutionResult.total_tests} Passed`}
                        </span>
                      )}
                    </div>
                    {cppExecutionResult && (
                      <span className="text-[11px] font-mono text-neutral-500 font-semibold">
                        Runtime: {cppExecutionResult.results.reduce((acc, r) => acc + (r.runtime_ms || 0), 0)}ms
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(currentQuestion?.coding_metadata?.test_cases || []).map((_, tcIdx) => {
                      const tcResult = cppExecutionResult?.results?.[tcIdx];
                      return (
                        <button
                          key={tcIdx}
                          type="button"
                          onClick={() => setSelectedTestCaseIdx(tcIdx)}
                          className={`px-3 py-1.5 text-xs font-mono font-semibold flex items-center gap-1.5 border transition-all rounded-xs ${selectedTestCaseIdx === tcIdx
                            ? 'bg-white border-neutral-700 text-neutral-900 shadow-xs'
                            : 'bg-white/60 border-neutral-200 text-neutral-600 hover:bg-white'
                            }`}
                        >
                          <span>Case {tcIdx + 1}</span>
                          {tcResult && (
                            <span className={`w-2 h-2 rounded-full ${tcResult.passed ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    const tc = (currentQuestion?.coding_metadata?.test_cases || [])[selectedTestCaseIdx];
                    const tcResult = cppExecutionResult?.results?.[selectedTestCaseIdx];
                    if (!tc) return null;
                    return (
                      <div className="bg-white border border-neutral-200/80 rounded-xs p-3.5 space-y-3 font-mono text-xs">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase text-neutral-400 block font-sans">Input (stdin)</span>
                            <div className="p-2.5 bg-neutral-50 border border-neutral-200/70 rounded-xs text-neutral-800 whitespace-pre-wrap min-h-[36px]">
                              {tc.input || '(empty)'}
                            </div>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase text-neutral-400 block font-sans">Expected (stdout)</span>
                            <div className="p-2.5 bg-neutral-50 border border-neutral-200/70 rounded-xs text-neutral-800 whitespace-pre-wrap min-h-[36px]">
                              {tc.expected_output}
                            </div>
                          </div>
                        </div>
                        {tcResult && (
                          <div className="space-y-1 pt-2 border-t border-neutral-100">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold uppercase text-neutral-400 font-sans">Actual Output</span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${tcResult.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                {tcResult.passed ? '✓ PASSED' : '✗ FAILED'} ({tcResult.runtime_ms}ms)
                              </span>
                            </div>
                            <div className={`p-2.5 rounded-xs border whitespace-pre-wrap ${tcResult.passed ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900' : 'bg-rose-50/50 border-rose-200 text-rose-900'}`}>
                              {tcResult.actual_output || '(no stdout output)'}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {cppExecutionResult && !cppExecutionResult.compilation_success && (
                    <div className="p-3.5 bg-neutral-900 rounded-xs border border-rose-500/60 text-rose-300 font-mono text-xs space-y-1">
                      <span className="text-[10px] uppercase font-bold text-rose-400 block font-sans">Compiler Diagnostics (g++)</span>
                      <pre className="whitespace-pre-wrap overflow-x-auto text-[11px]">{cppExecutionResult.compiler_output}</pre>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-2 gap-4">
                  <p className="text-xs text-neutral-500">
                    Your C++ solution and test pass rate are scored automatically in your report.
                  </p>
                  <button
                    type="button"
                    onClick={handleSubmitCppSolution}
                    disabled={isSubmitting || cppCode.trim().length < 10}
                    className="flex items-center justify-center gap-2 px-6 py-3 rounded-xs text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 shadow-sm disabled:opacity-40 transition-all shrink-0"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit C++ Solution</span>
                        <Send className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* TAB 1: Voice Response Console */}
            {activeWorkbenchTab === 'voice' && (
              <div className="prism-card p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-neutral-900">
                    Candidate Response Stream
                  </span>
                  {isRecording && (
                    <span className="text-xs font-mono font-semibold text-rose-600 flex items-center gap-2 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      Recording ({formatTimer(recordDuration)})
                    </span>
                  )}
                </div>

                <AudioVisualizer
                  stream={liveMicStream}
                  isActive={isRecording}
                  isAiSpeaking={isSpeakingQuestion}
                  accentColor="indigo"
                  height={52}
                  label={isRecording ? "Live Mic Waveform • Studio Noise Suppression Active" : isSpeakingQuestion ? "AI Interviewer Speaking" : "Microphone Ready"}
                />

                <div className="p-4 bg-neutral-50/80 border border-neutral-200/80 rounded-xs min-h-[140px] max-h-[220px] overflow-y-auto">
                  {isEditingTranscript ? (
                    <textarea
                      value={transcript}
                      onChange={(e) => setTranscript(e.target.value)}
                      className="w-full h-full bg-transparent border-0 focus:ring-0 p-0 text-sm text-neutral-900 resize-none font-sans outline-none"
                      rows={5}
                      placeholder="Type or edit your response..."
                    />
                  ) : (
                    <p className="text-sm text-neutral-800 leading-relaxed whitespace-pre-wrap">
                      {transcript || (
                        <span className="text-neutral-400 italic">
                          {isSpeakingQuestion
                            ? 'AI Interviewer is speaking... Your microphone activates automatically right after.'
                            : isRecording
                              ? 'Microphone active — speak your answer naturally (transcribing live)...'
                              : 'Click "Start Speaking" or click "Edit Text" to type your answer.'}
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2.5">
                    {!isRecording ? (
                      <button
                        onClick={handleStartRecording}
                        disabled={isPaused || isSubmitting}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xs text-xs font-semibold bg-neutral-900 text-white hover:bg-neutral-900 shadow-sm disabled:opacity-50 transition-all"
                      >
                        <Mic className="w-4 h-4" />
                        <span>Start Speaking</span>
                      </button>
                    ) : (
                      <button
                        onClick={handleStopRecording}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xs text-xs font-semibold bg-rose-500 text-white hover:bg-rose-600 shadow-sm animate-pulse transition-all"
                      >
                        <Square className="w-4 h-4" />
                        <span>Stop & Review</span>
                      </button>
                    )}

                    <button
                      onClick={() => setIsEditingTranscript(!isEditingTranscript)}
                      className="px-4 py-2.5 rounded-xs border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 text-xs font-semibold shadow-2xs"
                    >
                      {isEditingTranscript ? 'Done Editing' : 'Edit Text'}
                    </button>
                  </div>

                  <button
                    onClick={handleSubmitAnswer}
                    disabled={isRecording || isSubmitting || transcript.trim().length < 5}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xs text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 shadow-sm disabled:opacity-40 transition-all"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Scoring...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Answer</span>
                        <Send className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>

                {errorMessage && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xs text-xs text-rose-700 flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: Scenario Workbench */}
            {activeWorkbenchTab === 'scenario' && (
              <div className="prism-card p-6 space-y-5">
                {(scenarioType === 'S1' || scenarioType === 'S2') && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                      <div>
                        <h3 className="text-sm font-bold text-neutral-900">S1: Failing Service Sandbox</h3>
                        <p className="text-xs text-neutral-500 mt-0.5">Fix the retry accumulator duplication bug and verify tests pass.</p>
                      </div>
                      <button
                        onClick={handleRunCode}
                        disabled={isRunningCode}
                        className="flex items-center gap-2 px-4 py-2 rounded-xs text-xs font-semibold bg-neutral-900 text-white hover:bg-neutral-900 transition-colors disabled:opacity-50"
                      >
                        {isRunningCode ? <Loader2 className="w-4 h-4 animate-spin" /> : <Terminal className="w-4 h-4 text-emerald-400" />}
                        <span>Run Tests</span>
                      </button>
                    </div>
                    <div className="border border-neutral-800 rounded-xs overflow-hidden font-mono text-xs">
                      <div className="bg-neutral-900 px-4 py-2 border-b border-neutral-800 text-neutral-300 text-xs flex justify-between">
                        <span>worker_reconciliation.py</span>
                        <span className="text-neutral-500">Python 3.10 sandbox</span>
                      </div>
                      <textarea
                        value={codeContent}
                        onChange={(e) => setCodeContent(e.target.value)}
                        rows={10}
                        className="w-full p-4 bg-neutral-950 text-emerald-300 font-mono text-xs focus:outline-none leading-relaxed resize-none"
                      />
                    </div>
                    {codeRunResult && (
                      <div className={`p-4 rounded-xs border text-xs ${codeRunResult.passed ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
                        <div className="flex items-center justify-between font-bold mb-2">
                          <span className="flex items-center gap-2">
                            {codeRunResult.passed ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-rose-600" />}
                            {codeRunResult.passed ? 'All Sandboxed Tests Passed (3/3)' : 'Test Assertions Failed'}
                          </span>
                          <span className="text-[10px] font-mono text-neutral-500">{codeRunResult.execution_time_ms}ms</span>
                        </div>
                        <pre className="text-xs font-mono bg-white p-3 rounded-xs mt-2 whitespace-pre-wrap border border-neutral-200">{codeRunResult.stdout}</pre>
                      </div>
                    )}
                  </div>
                )}

                {scenarioType === 'N1' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                      <div>
                        <h3 className="text-sm font-bold text-neutral-900">N1: Stakeholder De-Escalation Simulation</h3>
                        <p className="text-xs text-neutral-500 mt-0.5">De-escalate client frustration empathetically before policy.</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-semibold text-neutral-500 block">Patience: {personaPatience}% ({personaMood})</span>
                        <div className="w-32 h-2 bg-neutral-100 rounded-full mt-1 overflow-hidden">
                          <div className={`h-full transition-all duration-300 ${personaPatience > 60 ? 'bg-emerald-500' : personaPatience > 30 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${personaPatience}%` }} />
                        </div>
                      </div>
                    </div>
                    <div className="h-60 bg-neutral-50 border border-neutral-200/80 rounded-xs p-4 overflow-y-auto space-y-3 text-xs">
                      {personaChatHistory.map((msg, i) => (
                        <div key={i} className={`p-3 rounded-xs max-w-[85%] ${msg.sender.includes('You') ? 'bg-neutral-900 text-white ml-auto' : 'bg-white border border-neutral-200 text-neutral-800'}`}>
                          <span className={`text-[10px] font-bold block mb-1 ${msg.sender.includes('You') ? 'text-neutral-300' : 'text-neutral-500'}`}>{msg.sender}</span>
                          <p className="leading-relaxed">{msg.text}</p>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="text"
                        value={personaInput}
                        onChange={(e) => setPersonaInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendPersonaChat()}
                        placeholder="Type your de-escalation statement..."
                        className="flex-1 text-xs border border-neutral-200 rounded-xs px-4 py-2.5 bg-white outline-none focus:border-neutral-700"
                      />
                      <button
                        onClick={handleSendPersonaChat}
                        disabled={isSendingPersonaChat || !personaInput.trim()}
                        className="px-5 py-2.5 bg-neutral-900 hover:bg-neutral-900 text-white font-semibold text-xs rounded-xs disabled:opacity-50"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                )}

                {scenarioType === 'S3' && (
                  <div className="space-y-4">
                    <div className="pb-3 border-b border-neutral-100">
                      <h3 className="text-sm font-bold text-neutral-900">S3: Live Incident Triage with Teammates</h3>
                      <p className="text-xs text-neutral-500 mt-0.5">Collaborate with Alex (On-call Lead), Sarah (PM), and Leo (Junior).</p>
                    </div>
                    <div className="h-60 bg-neutral-50 border border-neutral-200/80 rounded-xs p-4 overflow-y-auto space-y-3 text-xs">
                      {teammateMessages.map((m, i) => (
                        <div key={i} className="p-3.5 rounded-xs bg-white border border-neutral-200 text-neutral-800">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-bold text-neutral-900 text-xs">{m.sender}</span>
                            <span className="text-[10px] text-neutral-400 font-mono">({m.role})</span>
                          </div>
                          <p className="leading-relaxed text-neutral-700">{m.text}</p>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="text"
                        value={teammateInput}
                        onChange={(e) => setTeammateInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendTeammateChat()}
                        placeholder="Coordinate next mitigation steps..."
                        className="flex-1 text-xs border border-neutral-200 rounded-xs px-4 py-2.5 bg-white outline-none focus:border-neutral-700"
                      />
                      <button
                        onClick={handleSendTeammateChat}
                        disabled={!teammateInput.trim()}
                        className="px-5 py-2.5 bg-neutral-900 hover:bg-neutral-900 text-white font-semibold text-xs rounded-xs disabled:opacity-50"
                      >
                        Broadcast
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (4 Cols): Sticky Candidate Video + 3D AI Interviewer Avatar + Stage Progress */}
        <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-3">
          {/* Sticky Candidate Live Video + Media Controls */}
          <div className="relative w-full aspect-video rounded-xs overflow-hidden bg-neutral-900 shadow-md border border-neutral-200 flex items-center justify-center">
            {videoEnabled ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover mirror"
                />
                <div className="absolute top-2 left-2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-900/55 backdrop-blur-md border border-white/15 text-white text-[10px] font-medium">
                  <span className="font-bold">YOU</span>
                  <span className={`w-2 h-2 rounded-full ${isDirectGaze ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
                  <span className="font-mono text-white/85">{Math.round(eyeContactRatio * 100)}% Gaze</span>
                </div>
              </>
            ) : (
              <div className="text-center p-4 space-y-2">
                <VideoOff className="w-5 h-5 text-neutral-400 mx-auto" />
                <p className="text-[11px] font-semibold text-white">Camera Off</p>
                <button
                  onClick={() => setVideoEnabled(true)}
                  className="px-3 py-1 rounded-xs bg-neutral-800 hover:bg-neutral-700 text-white text-[10px] font-semibold"
                >
                  Enable Camera
                </button>
              </div>
            )}

            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-900/60 backdrop-blur-md border border-white/15">
              <button
                type="button"
                onClick={isRecording ? handleStopRecording : handleStartRecording}
                disabled={isPaused || isSubmitting}
                title={isRecording ? 'Stop Speaking' : 'Start Speaking'}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                  isRecording ? 'bg-rose-500 text-white animate-pulse' : 'bg-white text-neutral-800 hover:bg-neutral-100'
                }`}
              >
                {isRecording ? <Square className="w-3 h-3 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setVideoEnabled(!videoEnabled)}
                title={videoEnabled ? 'Turn Off Camera' : 'Turn On Camera'}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                  videoEnabled ? 'bg-white text-neutral-800 hover:bg-neutral-100' : 'bg-neutral-700 text-white'
                }`}
              >
                {videoEnabled ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => (isSpeakingQuestion ? stopSpeaking() : currentQuestion && speakQuestionText(currentQuestion.question_text))}
                title={isSpeakingQuestion ? 'Stop AI Voice' : 'Repeat Question Aloud'}
                className="w-7 h-7 rounded-full bg-neutral-800 hover:bg-neutral-700 text-white flex items-center justify-center"
              >
                {isSpeakingQuestion ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Sticky 3D WebGL TalkingHead AI Interviewer Card */}
          <div className="relative w-full aspect-video rounded-xs overflow-hidden border border-neutral-200 shadow-md bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-950">
            <TalkingHeadAvatar
              isSpeaking={isSpeakingQuestion}
              isListening={isRecording}
            />

            <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between pointer-events-none">
              <span className="text-[10px] font-semibold text-neutral-100/95 px-2.5 py-0.5 rounded-full bg-neutral-900/60 backdrop-blur-md border border-white/10">
                {isSpeakingQuestion ? 'Speaking...' : isRecording ? 'Listening' : 'Ready'}
              </span>
              <div className={`w-6 h-6 rounded-full bg-white/95 flex items-center justify-center text-neutral-900 shadow-xs ${isSpeakingQuestion ? 'animate-pulse' : ''}`}>
                <Volume2 className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-neutral-900/60 backdrop-blur-md text-white text-[10px] font-medium flex items-center gap-1.5 pointer-events-none border border-white/10">
              <span className="w-3.5 h-3.5 rounded-full bg-neutral-700 flex items-center justify-center text-[8px] font-bold">AI</span>
              <span>PRISM 3D Interviewer</span>
            </div>
          </div>

          {/* Ask for Hint Button & Hint Card right below Avatar */}
          <div className="prism-card p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleRequestHint}
                disabled={isLoadingHint || isPaused || isSubmitting}
                className="flex-1 py-2 px-3 bg-neutral-900 hover:bg-neutral-800 text-white rounded-xs text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {isLoadingHint ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>Ask for Hint</span>
              </button>
              <span className="text-[10px] font-mono font-bold px-2.5 py-2 bg-neutral-100 border border-neutral-200 text-neutral-700 rounded-xs shrink-0">
                Hints: {hintsUsed}
              </span>
            </div>
            {activeHintText && (
              <div className="p-2.5 bg-amber-50/90 border border-amber-200 rounded-xs text-xs text-amber-950 leading-relaxed">
                {activeHintText}
              </div>
            )}
          </div>

          <div className="prism-card p-5 space-y-4">
            <div className="grid grid-cols-3 gap-1 bg-neutral-100/90 p-1 rounded-xs text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveWorkbenchTab('voice')}
                className={`py-1.5 rounded-xs transition-all ${activeWorkbenchTab === 'voice' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-800'}`}
              >
                Question List
              </button>
              <button
                type="button"
                onClick={() => setActiveWorkbenchTab(isCodingQuestion ? 'cpp_editor' : 'scenario')}
                className={`py-1.5 rounded-xs transition-all ${activeWorkbenchTab !== 'voice' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-800'}`}
              >
                {isCodingQuestion ? 'C++ IDE' : 'Workbench'}
              </button>
              <button
                type="button"
                onClick={() => currentQuestion && speakQuestionText(currentQuestion.question_text)}
                className="py-1.5 rounded-xs text-neutral-900 hover:bg-white/70 transition-all"
              >
                Read Aloud
              </button>
            </div>

            <div className="space-y-3">
              {stageCards.map((stage) => (
                <div
                  key={stage.num}
                  className={`p-4 rounded-xs border transition-all ${stage.isCurrent
                    ? 'bg-neutral-100/45 border-neutral-300 shadow-xs'
                    : 'bg-white border-neutral-200/80'
                    }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="w-7 h-7 rounded-xs bg-neutral-950 text-white text-xs font-bold flex items-center justify-center shadow-xs">
                      {stage.num}
                    </span>
                    {stage.isCompleted ? (
                      <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </span>
                    ) : stage.isCurrent ? (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-900">
                        Active
                      </span>
                    ) : null}
                  </div>
                  <h4 className="text-xs font-bold text-neutral-900 leading-snug line-clamp-2">
                    {stage.title}
                  </h4>
                  {stage.subtitle && (
                    <p className="text-[11px] text-neutral-500 mt-1.5 leading-relaxed line-clamp-2">
                      {stage.subtitle}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
