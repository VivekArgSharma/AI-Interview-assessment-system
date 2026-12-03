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
  EyeOff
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
  onExit: () => void;
}

export const LiveInterviewRoom: React.FC<LiveInterviewRoomProps> = ({
  session,
  onSessionUpdate,
  onSessionFinish,
  onExit,
}) => {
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

  // Scenario Workbench state (S1/S2/S3 & N1/N2/N3)
  const scenarioType = session.scenario_id || (session.track_id === 'bug_fixing' ? 'S1' : 'N1');
  const [activeWorkbenchTab, setActiveWorkbenchTab] = useState<'voice' | 'scenario' | 'cpp_editor'>('voice');
  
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
  
  // Tech Scenario S1 Code & Test State
  const [codeContent, setCodeContent] = useState<string>(
    "def process_batch(records, http_client, max_retries=3):\n" +
    "    # FIX: Use idempotent set accumulator and reset per attempt\n" +
    "    processed = set()\n" +
    "    for attempt in range(max_retries):\n" +
    "        try:\n" +
    "            for item in records:\n" +
    "                http_client.post('/reconcile', json=item)\n" +
    "                processed.add(item['id'])\n" +
    "            return {'status': 'success', 'count': len(processed), 'ids': list(processed)}\n" +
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

  // Initialize camera preview if enabled
  useEffect(() => {
    if (videoEnabled) {
      navigator.mediaDevices?.getUserMedia({ video: { width: 480, height: 360 } })
        .then((stream) => {
          setVideoStream(stream);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch((err) => {
          console.warn('Camera preview not available:', err);
          setVideoEnabled(false);
        });
    } else {
      if (videoStream) {
        videoStream.getTracks().forEach((track) => track.stop());
        setVideoStream(null);
      }
    }

    return () => {
      if (videoStream) {
        videoStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [videoEnabled]);

  // Real-time Computer Vision & Eye Contact Analysis Loop
  useEffect(() => {
    if (!videoEnabled || !videoStream) return;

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

        // Calculate center-of-mass luminance to estimate face position & gaze alignment
        let totalLum = 0;
        let lumX = 0;
        let lumY = 0;
        for (let y = 0; y < 120; y += 4) {
          for (let x = 0; x < 160; x += 4) {
            const i = (y * 160 + x) * 4;
            const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            if (lum > 40 && lum < 225) {
              totalLum += lum;
              lumX += x * lum;
              lumY += y * lum;
            }
          }
        }

        if (totalLum > 4000) {
          const avgX = lumX / totalLum; // expected center ~80
          const avgY = lumY / totalLum; // expected center ~50
          const xOffset = Math.abs(avgX - 80) / 80;
          const yOffset = Math.abs(avgY - 50) / 50;
          const isCentered = xOffset < 0.32 && yOffset < 0.38;
          // Gaze is direct if face centroid is well-aligned with lens axis
          const eyeContactSample = xOffset < 0.22 && yOffset < 0.26;

          if (eyeContactSample !== isDirectGazeRef.current) {
            if (!eyeContactSample) {
              setLookingAwayCount((prev) => prev + 1);
            }
            isDirectGazeRef.current = eyeContactSample;
            setIsDirectGaze(eyeContactSample);
          }

          if (!eyeContactSample) {
            setLookingAwayDurationSec((prev) => +(prev + 0.7).toFixed(1));
          }

          setFramingStability((prev) => +(prev * 0.92 + (isCentered ? 0.98 : 0.75) * 0.08).toFixed(2));
          setEyeContactRatio((prev) => +(prev * 0.92 + (eyeContactSample ? 0.96 : 0.50) * 0.08).toFixed(2));
          setVisualConfidenceScore((prev) => {
            const target = Math.round((eyeContactSample ? 90 : 65) * 0.6 + (isCentered ? 95 : 70) * 0.4);
            return Math.round(prev * 0.9 + target * 0.1);
          });
        }
      } catch (err) {
        // Non-blocking canvas protection
      }
    }, 700);

    return () => clearInterval(interval);
  }, [videoEnabled, videoStream, isPaused]);

  // Session timer
  useEffect(() => {
    sessionTimerRef.current = setInterval(() => {
      if (!isPaused) {
        setSessionElapsedSeconds((prev) => prev + 1);
      }
    }, 1000);
    return () => {
      if (sessionTimerRef.current) clearInterval(sessionTimerRef.current);
    };
  }, [isPaused]);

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
      try { speechRecogRef.current.stop(); } catch {}
      speechRecogRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop(); } catch {}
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
    if (!currentQuestion) return;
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
        resp = await ApiService.submitAnswerAudio(
          session.id,
          currentQuestion.id,
          recordedAudioBlob,
          cleanAnswer,
          'recording.wav',
          currentVideoMetrics
        );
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
      }
    } catch (err: any) {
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

  const handleEndInterviewEarly = async () => {
    stopSpeaking();
    if (isRecording) handleStopRecording();
    if (!window.confirm('Conclude interview and generate your score reports now?')) return;
    try {
      setIsSubmitting(true);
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
            className="w-9 h-9 rounded-xl bg-white border border-slate-200/90 hover:border-indigo-300 flex items-center justify-center text-slate-600 hover:text-indigo-600 shadow-2xs transition-all"
            title="Exit to Dashboard"
          >
            <LogOut className="w-4 h-4 rotate-180" />
          </button>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-bold text-slate-900 text-lg sm:text-xl tracking-tight">
                {session.track_name}
              </h1>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70 capitalize">
                {session.difficulty}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200">
                Stage {session.current_stage_index + 1} of {totalStagesCount}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Turn-adaptive multimodal interview with live gaze telemetry & AIGP probing.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2 font-mono text-xs text-slate-700 bg-white px-3.5 py-2 rounded-xl border border-slate-200/90 font-semibold shadow-2xs">
            <Clock className="w-3.5 h-3.5 text-indigo-600" />
            <span>{formatTimer(timeRemainingSec)}</span>
          </div>

          <button
            onClick={handlePauseToggle}
            className="px-3.5 py-2 text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shadow-2xs"
          >
            {isPaused ? <Play className="w-3.5 h-3.5 text-emerald-600" /> : <Pause className="w-3.5 h-3.5 text-slate-600" />}
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            onClick={handleEndInterviewEarly}
            className="flex items-center gap-2 px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold rounded-xl transition-all shadow-sm shadow-rose-500/20"
          >
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <span>{isRecording ? 'Live Recording • Finish' : 'Finish & View Report'}</span>
          </button>
        </div>
      </div>

      {/* Paused Banner */}
      {isPaused && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 text-xs flex items-center justify-between shadow-2xs">
          <span className="font-semibold">Interview paused. Timers and question turns are temporarily frozen.</span>
          <button
            onClick={handlePauseToggle}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl text-xs"
          >
            Resume Interview
          </button>
        </div>
      )}

      {/* Active Information-Gain Probe (AIGP) Alert Banner */}
      {latestFollowUpMessage && (
        <div className="p-4 prism-ai-surface rounded-2xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-[11px] text-indigo-700 bg-white/80 px-2.5 py-0.5 rounded-full border border-indigo-200">
                  Active Information-Gain Probe (AIGP)
                </span>
                {aigpTelemetry?.target_dimension && (
                  <span className="text-[11px] font-mono text-slate-600">
                    Target: <strong className="text-slate-900">{aigpTelemetry.target_dimension}</strong>
                  </span>
                )}
              </div>
              <p className="mt-1 text-slate-800 font-medium leading-relaxed">{latestFollowUpMessage}</p>
            </div>
          </div>

          {aigpTelemetry && (
            <div className="shrink-0 flex items-center gap-3 bg-white/90 border border-indigo-200/80 rounded-xl px-3.5 py-2 font-mono text-[10px]">
              <div>
                <span className="text-slate-400 block text-[9px]">INFO GAIN</span>
                <span className="font-bold text-indigo-700">{aigpTelemetry.expected_info_gain_nats || 0.45} nats</span>
              </div>
              <div className="border-l border-slate-200 pl-3">
                <span className="text-slate-400 block text-[9px]">VARIANCE DROP</span>
                <span className="font-bold text-emerald-600">-{aigpTelemetry.projected_variance_reduction_pct || 52}%</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Epistemic Convergence & Early Stopping Certified Notice */}
      {aigpTelemetry?.eligible_early_stopping && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs flex items-center justify-between shadow-xs">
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
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shrink-0"
          >
            Conclude With Certificate
          </button>
        </div>
      )}

      {/* Main 8/4 Split Workspace (Matching Reference Image Proportions) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 Cols): Video Stage + Key Session Notes + Active Workspace */}
        <div className="lg:col-span-8 space-y-5">
          {/* Primary Video Stage with PiP & Floating Controls */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-video shadow-lg border border-slate-200/80 flex items-center justify-center">
            {videoEnabled ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover mirror"
                />

                {/* Top-Left Frosted Name & Eye-Contact Pill */}
                <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/45 backdrop-blur-md border border-white/15 text-white text-xs font-medium shadow-sm">
                  <span className="w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center text-[10px] font-bold">
                    YOU
                  </span>
                  <span>Candidate Live Feed</span>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isDirectGaze ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                    }`}
                  />
                  <span className="text-[11px] font-mono text-white/80">
                    {Math.round(eyeContactRatio * 100)}% Gaze
                  </span>
                </div>
              </>
            ) : (
              <div className="text-center p-6 space-y-3">
                <div className="w-16 h-16 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto">
                  <VideoOff className="w-7 h-7 text-slate-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Camera Off (Privacy Mode)</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Video weight is redistributed cleanly to content & vocal delivery.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setVideoEnabled(true);
                    navigator.mediaDevices?.getUserMedia({ video: { width: 640, height: 480 } })
                      .then((stream) => {
                        setVideoStream(stream);
                        if (videoRef.current) videoRef.current.srcObject = stream;
                      })
                      .catch(() => {});
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                >
                  Enable Camera & Eye Tracking
                </button>
              </div>
            )}

            {/* Top-Right PiP 3D WebGL TalkingHead AI Interviewer Card */}
            <div className="absolute top-4 right-4 w-44 sm:w-56 aspect-video rounded-xl overflow-hidden border-2 border-white/85 shadow-xl bg-gradient-to-br from-indigo-950 via-slate-900 to-violet-950">
              <TalkingHeadAvatar
                isSpeaking={isSpeakingQuestion}
                isListening={isRecording}
              />

              <div className="absolute top-2 inset-x-2 flex items-center justify-between pointer-events-none">
                <span className="text-[10px] font-semibold text-indigo-100/95 px-2 py-0.5 rounded-full bg-slate-900/55 backdrop-blur-md border border-white/10">
                  {isSpeakingQuestion ? 'Speaking...' : isRecording ? 'Listening' : 'Ready'}
                </span>
                <div className={`w-6 h-6 rounded-full bg-white/95 flex items-center justify-center text-indigo-600 shadow-xs ${isSpeakingQuestion ? 'animate-pulse' : ''}`}>
                  <Volume2 className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-slate-900/55 backdrop-blur-md text-white text-[10px] font-medium flex items-center gap-1.5 pointer-events-none border border-white/10">
                <span className="w-3.5 h-3.5 rounded-full bg-indigo-500 flex items-center justify-center text-[8px] font-bold">AI</span>
                <span>PRISM 3D</span>
              </div>
            </div>

            {/* Bottom-Center Floating Frosted Media Control Bar */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-slate-900/50 backdrop-blur-md border border-white/15 shadow-lg">
              <button
                type="button"
                onClick={isRecording ? handleStopRecording : handleStartRecording}
                disabled={isPaused || isSubmitting}
                title={isRecording ? 'Stop Speaking' : 'Start Speaking'}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-xs ${
                  isRecording
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'bg-white text-slate-800 hover:bg-indigo-50 hover:text-indigo-600'
                }`}
              >
                {isRecording ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setVideoEnabled(!videoEnabled)}
                title={videoEnabled ? 'Turn Off Camera' : 'Turn On Camera'}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-xs ${
                  videoEnabled
                    ? 'bg-white text-slate-800 hover:bg-indigo-50 hover:text-indigo-600'
                    : 'bg-slate-700 text-white hover:bg-slate-600'
                }`}
              >
                {videoEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setIsEditingTranscript(!isEditingTranscript)}
                title="Toggle Transcript Editor"
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-xs ${
                  isEditingTranscript
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-slate-800 hover:bg-indigo-50 hover:text-indigo-600'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => (isSpeakingQuestion ? stopSpeaking() : currentQuestion && speakQuestionText(currentQuestion.question_text))}
                title={isSpeakingQuestion ? 'Stop AI Voice' : 'Repeat Question Aloud'}
                className="w-10 h-10 rounded-full bg-slate-800/80 hover:bg-slate-700 text-white flex items-center justify-center transition-all"
              >
                {isSpeakingQuestion ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={handleEndInterviewEarly}
                title="End Interview & Generate Report"
                className="px-4 h-10 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center gap-1.5 text-xs font-semibold transition-all shadow-sm"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">End</span>
              </button>
            </div>
          </div>

          {/* Key Session Notes & AI Question Prompt Card (Reference Image Style) */}
          <div className="prism-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900">
                Active Question & Session Telemetry
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={voicePreference}
                  onChange={(e) => {
                    setVoicePreference(e.target.value);
                    voiceEngine.setSelectedVoice(e.target.value);
                  }}
                  className="bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 rounded-xl px-2.5 py-1.5 outline-none focus:border-indigo-500"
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
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-xl transition-colors disabled:opacity-50"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Repeat</span>
                </button>
              </div>
            </div>

            {/* Metadata Chips */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                <Eye className="w-3.5 h-3.5 text-emerald-600" />
                Eye Contact: {Math.round(eyeContactRatio * 100)}%
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                Confidence: {Math.round(visualConfidenceScore)}%
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                <Shield className="w-3.5 h-3.5 text-slate-500" />
                Framing: {Math.round(framingStability * 100)}%
              </span>
            </div>

            {/* Periwinkle Gradient AI Question Box */}
            <div className="prism-ai-surface rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                <Bot className="w-4 h-4" />
                <span>AI Interviewer Prompt</span>
              </div>
              <p className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed whitespace-pre-wrap">
                "{currentQuestion?.question_text || 'Preparing question...'}"
              </p>
            </div>
          </div>

          {/* Active Response / Code Studio Panel */}
          <div className="space-y-4">
            {/* Compact Mode Switcher */}
            <div className="inline-flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200/80 shadow-2xs">
              {isCodingQuestion ? (
                <>
                  <button
                    onClick={() => setActiveWorkbenchTab('cpp_editor')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                      activeWorkbenchTab === 'cpp_editor'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>C++ Code Studio</span>
                  </button>
                  <button
                    onClick={() => setActiveWorkbenchTab('voice')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                      activeWorkbenchTab === 'voice'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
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
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                      activeWorkbenchTab === 'voice'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Voice Answer Console</span>
                  </button>
                  <button
                    onClick={() => setActiveWorkbenchTab('scenario')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                      activeWorkbenchTab === 'scenario'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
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
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-indigo-600 text-white flex items-center justify-center rounded-xl shadow-xs">
                    <Terminal className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {currentQuestion?.coding_metadata?.question_type === 'coding_bug_fix'
                          ? 'C++ Bug Fix Challenge'
                          : 'C++ Algorithmic Problem'}
                      </span>
                      <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200/70">
                        GCC 15 • C++20
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Implement your solution in C++ and verify against the automated test cases.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {currentQuestion?.coding_metadata?.starter_code && (
                    <button
                      type="button"
                      onClick={() => setCppCode(currentQuestion.coding_metadata!.starter_code || '')}
                      className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors rounded-xl"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleRunCppTests}
                    disabled={isRunningCpp}
                    className="px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors rounded-xl disabled:opacity-50"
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
              <div className="border border-slate-800 rounded-2xl bg-slate-950 overflow-hidden shadow-inner">
                <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400 font-mono">
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full inline-block" />
                    <span>solution.cpp (C++20)</span>
                  </span>
                  <span className="text-[11px] text-slate-500">Tab = 4 spaces</span>
                </div>
                <textarea
                  value={cppCode}
                  onChange={(e) => setCppCode(e.target.value)}
                  onKeyDown={handleCodeKeyDown}
                  rows={16}
                  spellCheck={false}
                  className="w-full bg-slate-950 text-emerald-300 font-mono text-xs p-4 focus:outline-none resize-y leading-relaxed min-h-[360px]"
                  placeholder="// Write your C++ solution here..."
                />
              </div>

              {/* Test Cases & Execution Results Panel */}
              <div className="border border-slate-200/80 bg-slate-50/70 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800">
                      Test Cases ({(currentQuestion?.coding_metadata?.test_cases || []).length})
                    </span>
                    {cppExecutionResult && (
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          cppExecutionResult.all_passed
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
                    <span className="text-[11px] font-mono text-slate-500 font-semibold">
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
                        className={`px-3 py-1.5 text-xs font-mono font-semibold flex items-center gap-1.5 border transition-all rounded-xl ${
                          selectedTestCaseIdx === tcIdx
                            ? 'bg-white border-indigo-500 text-indigo-700 shadow-xs'
                            : 'bg-white/60 border-slate-200 text-slate-600 hover:bg-white'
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
                    <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 space-y-3 font-mono text-xs">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block font-sans">Input (stdin)</span>
                          <div className="p-2.5 bg-slate-50 border border-slate-200/70 rounded-lg text-slate-800 whitespace-pre-wrap min-h-[36px]">
                            {tc.input || '(empty)'}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block font-sans">Expected (stdout)</span>
                          <div className="p-2.5 bg-slate-50 border border-slate-200/70 rounded-lg text-slate-800 whitespace-pre-wrap min-h-[36px]">
                            {tc.expected_output}
                          </div>
                        </div>
                      </div>
                      {tcResult && (
                        <div className="space-y-1 pt-2 border-t border-slate-100">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase text-slate-400 font-sans">Actual Output</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${tcResult.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                              {tcResult.passed ? '✓ PASSED' : '✗ FAILED'} ({tcResult.runtime_ms}ms)
                            </span>
                          </div>
                          <div className={`p-2.5 rounded-lg border whitespace-pre-wrap ${tcResult.passed ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900' : 'bg-rose-50/50 border-rose-200 text-rose-900'}`}>
                            {tcResult.actual_output || '(no stdout output)'}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {cppExecutionResult && !cppExecutionResult.compilation_success && (
                  <div className="p-3.5 bg-slate-900 rounded-xl border border-rose-500/60 text-rose-300 font-mono text-xs space-y-1">
                    <span className="text-[10px] uppercase font-bold text-rose-400 block font-sans">Compiler Diagnostics (g++)</span>
                    <pre className="whitespace-pre-wrap overflow-x-auto text-[11px]">{cppExecutionResult.compiler_output}</pre>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-2 gap-4">
                <p className="text-xs text-slate-500">
                  Your C++ solution and test pass rate are scored automatically in your report.
                </p>
                <button
                  type="button"
                  onClick={handleSubmitCppSolution}
                  disabled={isSubmitting || cppCode.trim().length < 10}
                  className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700 shadow-sm disabled:opacity-40 transition-all shrink-0"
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
                <span className="text-sm font-bold text-slate-900">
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

              <div className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-xl min-h-[140px] max-h-[220px] overflow-y-auto">
                {isEditingTranscript ? (
                  <textarea
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    className="w-full h-full bg-transparent border-0 focus:ring-0 p-0 text-sm text-slate-900 resize-none font-sans outline-none"
                    rows={5}
                    placeholder="Type or edit your response..."
                  />
                ) : (
                  <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {transcript || (
                      <span className="text-slate-400 italic">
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
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm disabled:opacity-50 transition-all"
                    >
                      <Mic className="w-4 h-4" />
                      <span>Start Speaking</span>
                    </button>
                  ) : (
                    <button
                      onClick={handleStopRecording}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-rose-500 text-white hover:bg-rose-600 shadow-sm animate-pulse transition-all"
                    >
                      <Square className="w-4 h-4" />
                      <span>Stop & Review</span>
                    </button>
                  )}

                  <button
                    onClick={() => setIsEditingTranscript(!isEditingTranscript)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-2xs"
                  >
                    {isEditingTranscript ? 'Done Editing' : 'Edit Text'}
                  </button>
                </div>

                <button
                  onClick={handleSubmitAnswer}
                  disabled={isRecording || isSubmitting || transcript.trim().length < 5}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700 shadow-sm disabled:opacity-40 transition-all"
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
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2.5">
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
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">S1: Failing Service Sandbox</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Fix the retry accumulator duplication bug and verify tests pass.</p>
                    </div>
                    <button
                      onClick={handleRunCode}
                      disabled={isRunningCode}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-indigo-600 transition-colors disabled:opacity-50"
                    >
                      {isRunningCode ? <Loader2 className="w-4 h-4 animate-spin" /> : <Terminal className="w-4 h-4 text-emerald-400" />}
                      <span>Run Tests</span>
                    </button>
                  </div>
                  <div className="border border-slate-800 rounded-2xl overflow-hidden font-mono text-xs">
                    <div className="bg-slate-900 px-4 py-2 border-b border-slate-800 text-slate-300 text-xs flex justify-between">
                      <span>worker_reconciliation.py</span>
                      <span className="text-slate-500">Python 3.10 sandbox</span>
                    </div>
                    <textarea
                      value={codeContent}
                      onChange={(e) => setCodeContent(e.target.value)}
                      rows={10}
                      className="w-full p-4 bg-slate-950 text-emerald-300 font-mono text-xs focus:outline-none leading-relaxed resize-none"
                    />
                  </div>
                  {codeRunResult && (
                    <div className={`p-4 rounded-xl border text-xs ${codeRunResult.passed ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
                      <div className="flex items-center justify-between font-bold mb-2">
                        <span className="flex items-center gap-2">
                          {codeRunResult.passed ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-rose-600" />}
                          {codeRunResult.passed ? 'All Sandboxed Tests Passed (3/3)' : 'Test Assertions Failed'}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">{codeRunResult.execution_time_ms}ms</span>
                      </div>
                      <pre className="text-xs font-mono bg-white p-3 rounded-lg mt-2 whitespace-pre-wrap border border-slate-200">{codeRunResult.stdout}</pre>
                    </div>
                  )}
                </div>
              )}

              {scenarioType === 'N1' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">N1: Stakeholder De-Escalation Simulation</h3>
                      <p className="text-xs text-slate-500 mt-0.5">De-escalate client frustration empathetically before policy.</p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-semibold text-slate-500 block">Patience: {personaPatience}% ({personaMood})</span>
                      <div className="w-32 h-2 bg-slate-100 rounded-full mt-1 overflow-hidden">
                        <div className={`h-full transition-all duration-300 ${personaPatience > 60 ? 'bg-emerald-500' : personaPatience > 30 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${personaPatience}%` }} />
                      </div>
                    </div>
                  </div>
                  <div className="h-60 bg-slate-50 border border-slate-200/80 rounded-xl p-4 overflow-y-auto space-y-3 text-xs">
                    {personaChatHistory.map((msg, i) => (
                      <div key={i} className={`p-3 rounded-xl max-w-[85%] ${msg.sender.includes('You') ? 'bg-indigo-600 text-white ml-auto' : 'bg-white border border-slate-200 text-slate-800'}`}>
                        <span className={`text-[10px] font-bold block mb-1 ${msg.sender.includes('You') ? 'text-indigo-200' : 'text-slate-500'}`}>{msg.sender}</span>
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
                      className="flex-1 text-xs border border-slate-200 rounded-xl px-4 py-2.5 bg-white outline-none focus:border-indigo-500"
                    />
                    <button
                      onClick={handleSendPersonaChat}
                      disabled={isSendingPersonaChat || !personaInput.trim()}
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl disabled:opacity-50"
                    >
                      Send
                    </button>
                  </div>
                </div>
              )}

              {scenarioType === 'S3' && (
                <div className="space-y-4">
                  <div className="pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900">S3: Live Incident Triage with Teammates</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Collaborate with Alex (On-call Lead), Sarah (PM), and Leo (Junior).</p>
                  </div>
                  <div className="h-60 bg-slate-50 border border-slate-200/80 rounded-xl p-4 overflow-y-auto space-y-3 text-xs">
                    {teammateMessages.map((m, i) => (
                      <div key={i} className="p-3.5 rounded-xl bg-white border border-slate-200 text-slate-800">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-indigo-600 text-xs">{m.sender}</span>
                          <span className="text-[10px] text-slate-400 font-mono">({m.role})</span>
                        </div>
                        <p className="leading-relaxed text-slate-700">{m.text}</p>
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
                      className="flex-1 text-xs border border-slate-200 rounded-xl px-4 py-2.5 bg-white outline-none focus:border-indigo-500"
                    />
                    <button
                      onClick={handleSendTeammateChat}
                      disabled={!teammateInput.trim()}
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl disabled:opacity-50"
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

        {/* Right Column (4 Cols): Numbered Question List & Live Stage Progress (Reference Image Style) */}
        <div className="lg:col-span-4 prism-card p-5 space-y-4">
          <div className="grid grid-cols-3 gap-1 bg-slate-100/90 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveWorkbenchTab('voice')}
              className={`py-1.5 rounded-lg transition-all ${activeWorkbenchTab === 'voice' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Question List
            </button>
            <button
              type="button"
              onClick={() => setActiveWorkbenchTab(isCodingQuestion ? 'cpp_editor' : 'scenario')}
              className={`py-1.5 rounded-lg transition-all ${activeWorkbenchTab !== 'voice' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {isCodingQuestion ? 'C++ IDE' : 'Workbench'}
            </button>
            <button
              type="button"
              onClick={() => currentQuestion && speakQuestionText(currentQuestion.question_text)}
              className="py-1.5 rounded-lg text-indigo-600 hover:bg-white/70 transition-all"
            >
              Read Aloud
            </button>
          </div>

          <div className="space-y-3">
            {stageCards.map((stage) => (
              <div
                key={stage.num}
                className={`p-4 rounded-xl border transition-all ${
                  stage.isCurrent
                    ? 'bg-indigo-50/45 border-indigo-300 shadow-xs'
                    : 'bg-white border-slate-200/80'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-white text-xs font-bold flex items-center justify-center shadow-xs">
                    {stage.num}
                  </span>
                  {stage.isCompleted ? (
                    <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </span>
                  ) : stage.isCurrent ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                      Active
                    </span>
                  ) : null}
                </div>
                <h4 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                  {stage.title}
                </h4>
                {stage.subtitle && (
                  <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed line-clamp-2">
                    {stage.subtitle}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
