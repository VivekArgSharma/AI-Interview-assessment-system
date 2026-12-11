import {
  HealthResponse,
  RoleQuestions,
  AssessResponse,
  MetricsResponse,
  AudioTranscriptionResponse,
  AudioAnalysisResponse,
  User,
  AuthResponse,
  InterviewTrack,
  TrackRubricCriterion,
  InterviewSessionData,
  QuestionData,
  AnswerResponseData,
  SessionReportData,
  SessionHistoryItem,
  ProgressOverviewData,
  CriterionTrendData,
  RecommendationData,
  MockQuestionData,
  MockAssessResult,
  RecruiterScorecardData,
  GroundedRepoData,
  GroundedQuestionData,
  RepoGroundedAssessResult,
  ResumeClaimData,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export class ApiService {
  private static TOKEN_KEY = 'interview_auth_token';

  static getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  static setToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  static removeToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
  }

  private static getHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
    const headers: Record<string, string> = { ...extraHeaders };
    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  // ==================== Health & System ====================

  static async getHealth(): Promise<HealthResponse> {
    const res = await fetch(`${API_BASE_URL}/health`);
    if (!res.ok) {
      throw new Error(`Health check failed with status ${res.status}`);
    }
    return res.json();
  }

  static async getMetrics(): Promise<MetricsResponse> {
    const res = await fetch(`${API_BASE_URL}/metrics`);
    if (!res.ok) {
      throw new Error(`Failed to load model metrics (${res.status})`);
    }
    return res.json();
  }

  // ==================== Authentication ====================

  static async register(data: { email: string; password: string; display_name: string; consent_recording?: boolean }): Promise<AuthResponse> {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.detail || 'Registration failed');
    }
    const result: AuthResponse = await res.json();
    this.setToken(result.access_token);
    return result;
  }

  static async login(data: { email: string; password: string }): Promise<AuthResponse> {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.detail || 'Invalid email or password');
    }
    const result: AuthResponse = await res.json();
    this.setToken(result.access_token);
    return result;
  }

  static logout(): void {
    this.removeToken();
  }

  static async getMe(): Promise<User> {
    const res = await fetch(`${API_BASE_URL}/users/me`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to retrieve user profile');
    }
    return res.json();
  }

  static async updateProfile(data: { display_name?: string; consent_recording?: boolean }): Promise<User> {
    const res = await fetch(`${API_BASE_URL}/users/me`, {
      method: 'PATCH',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      throw new Error('Failed to update profile');
    }
    return res.json();
  }

  static async deleteAccount(): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/users/me`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to delete account');
    }
    this.removeToken();
  }

  // ==================== Tracks & Rubrics ====================

  static async getTracks(): Promise<InterviewTrack[]> {
    const res = await fetch(`${API_BASE_URL}/interview-tracks`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Failed to load interview tracks (${res.status})`);
    }
    return res.json();
  }

  static async getTrackRubric(trackId: string): Promise<TrackRubricCriterion[]> {
    const res = await fetch(`${API_BASE_URL}/interview-tracks/${trackId}/rubric`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Failed to load rubric for track ${trackId}`);
    }
    return res.json();
  }

  // ==================== Interview Sessions ====================

  static async createSession(data: {
    track_id: string;
    difficulty: string;
    duration_minutes: number;
    voice_preference?: string;
    video_enabled?: boolean;
  }): Promise<InterviewSessionData> {
    const res = await fetch(`${API_BASE_URL}/interviews`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        track_id: data.track_id,
        difficulty: data.difficulty,
        duration_minutes: data.duration_minutes,
        voice_preference: data.voice_preference,
        video_enabled: data.video_enabled !== false,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.detail || 'Failed to create interview session');
    }
    return res.json();
  }

  static async getSession(sessionId: string): Promise<InterviewSessionData> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to retrieve interview session');
    }
    return res.json();
  }

  static async startSession(
    sessionId: string,
    scenarioId?: string,
    videoEnabled: boolean = true
  ): Promise<InterviewSessionData> {
    const params = new URLSearchParams();
    if (scenarioId) params.append('scenario_id', scenarioId);
    params.append('video_enabled', String(videoEnabled !== false));
    const url = `${API_BASE_URL}/interviews/${sessionId}/start${params.toString() ? `?${params.toString()}` : ''}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to start interview session');
    }
    return res.json();
  }

  static async pauseSession(sessionId: string): Promise<InterviewSessionData> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/pause`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to pause interview session');
    }
    return res.json();
  }

  static async resumeSession(sessionId: string): Promise<InterviewSessionData> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/resume`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to resume interview session');
    }
    return res.json();
  }

  static async endSession(sessionId: string): Promise<{ message: string; session_id: string; report_id: string }> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/end`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || 'Failed to end interview session');
    }
    return res.json();
  }

  static async getCurrentQuestion(sessionId: string): Promise<QuestionData | null> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/current-question`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      return null;
    }
    return res.json();
  }

  static async nextShowcaseQuestion(sessionId: string): Promise<{
    next_action: string;
    current_stage_index: number;
    current_stage: string;
    next_question: QuestionData | null;
  }> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/next-showcase-question`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.detail || 'Failed to load next showcase question');
    }
    return res.json();
  }

  static async discardShowcaseSession(sessionId: string): Promise<void> {
    await fetch(`${API_BASE_URL}/interviews/${sessionId}/discard`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    }).catch(() => {});
  }

  static async requestSessionHint(
    sessionId: string,
    questionId?: string,
    code?: string
  ): Promise<{ hint_number: number; total_hints_used: number; hint_text: string; hints_log: any[] }> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/hint`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ question_id: questionId, code }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.detail || 'Failed to fetch hint');
    }
    return res.json();
  }

  static async submitAnswerText(
    sessionId: string,
    questionId: string,
    transcript: string,
    isEdited: boolean = false,
    codeSubmission?: string,
    codeTestResults?: any,
    videoMetrics?: any
  ): Promise<AnswerResponseData> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/answers`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        question_id: questionId,
        transcript,
        is_edited: isEdited,
        code_submission: codeSubmission,
        code_test_results: codeTestResults,
        video_metrics: videoMetrics,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.detail || 'Failed to submit answer');
    }
    return res.json();
  }

  static async recordVideoTelemetry(
    sessionId: string,
    metrics: {
      eye_contact_ratio: number;
      framing_stability: number;
      head_pose_variance: number;
      looking_away_count: number;
      looking_away_duration_seconds: number;
      visual_confidence_score: number;
      descriptive_notes?: string;
    }
  ): Promise<any> {
    try {
      const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/video-telemetry`, {
        method: 'POST',
        headers: this.getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(metrics),
      });
      if (!res.ok) return null;
      return res.json();
    } catch {
      return null;
    }
  }

  static async uploadSessionVideo(
    sessionId: string,
    videoBlob: Blob,
    gazeTimeline: Array<{ t: number; direct: boolean; ratio: number }>
  ): Promise<any> {
    try {
      const formData = new FormData();
      formData.append('file', videoBlob, `${sessionId}.webm`);
      formData.append('gaze_timeline', JSON.stringify(gazeTimeline));
      const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/video`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: formData,
      });
      if (!res.ok) return null;
      return res.json();
    } catch {
      return null;
    }
  }

  static async runCppCode(
    code: string,
    testCases: Array<{ input: string; expected_output: string }>,
    timeoutSeconds: number = 4.0
  ): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/code/run-cpp`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        code,
        test_cases: testCases,
        timeout_seconds: timeoutSeconds,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.detail || 'Failed to execute C++ code');
    }
    return res.json();
  }

  static async getSampleCodingChallenges(): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/code/sample-challenges`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to load sample coding challenges');
    }
    return res.json();
  }

  static async submitAnswerAudio(
    sessionId: string,
    questionId: string,
    audioBlob: Blob,
    editedTranscript?: string,
    filename: string = 'recording.wav',
    videoMetrics?: any
  ): Promise<AnswerResponseData> {
    const formData = new FormData();
    formData.append('question_id', questionId);
    formData.append('file', audioBlob, filename);
    if (editedTranscript) {
      formData.append('edited_transcript', editedTranscript);
    }
    if (videoMetrics) {
      formData.append('video_metrics', JSON.stringify(videoMetrics));
    }

    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/answers/audio`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.detail || 'Failed to process spoken answer');
    }
    return res.json();
  }

  static async getSessionReport(sessionId: string): Promise<SessionReportData> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/report`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to load session report');
    }
    return res.json();
  }

  static async getHistory(): Promise<SessionHistoryItem[]> {
    const res = await fetch(`${API_BASE_URL}/interviews/history`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to load session history');
    }
    return res.json();
  }

  // ==================== Progress & Analytics ====================

  static async getProgressOverview(): Promise<ProgressOverviewData> {
    const res = await fetch(`${API_BASE_URL}/progress/overview`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to load progress overview');
    }
    return res.json();
  }

  static async getCriteriaTrends(): Promise<CriterionTrendData[]> {
    const res = await fetch(`${API_BASE_URL}/progress/criteria`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to load criteria trends');
    }
    return res.json();
  }

  static async getRecommendations(): Promise<RecommendationData[]> {
    const res = await fetch(`${API_BASE_URL}/progress/recommendations`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to load recommendations');
    }
    return res.json();
  }

  // ==================== Legacy Single-Question Methods ====================

  static async getQuestions(): Promise<Record<string, RoleQuestions>> {
    const res = await fetch(`${API_BASE_URL}/questions`);
    if (!res.ok) {
      throw new Error(`Failed to load interview questions (${res.status})`);
    }
    return res.json();
  }

  static async transcribeAudio(
    audioBlob: Blob,
    filename: string = 'recording.wav'
  ): Promise<AudioTranscriptionResponse> {
    const formData = new FormData();
    formData.append('file', audioBlob, filename);

    const res = await fetch(`${API_BASE_URL}/audio/transcribe`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => null);
      throw new Error(errorData?.detail || `Transcription failed with status ${res.status}`);
    }
    return res.json();
  }

  static async analyzeAudio(
    audioBlob: Blob,
    transcript?: string,
    filename: string = 'recording.wav'
  ): Promise<AudioAnalysisResponse> {
    const formData = new FormData();
    formData.append('file', audioBlob, filename);
    if (transcript) {
      formData.append('transcript', transcript);
    }

    const res = await fetch(`${API_BASE_URL}/audio/analyze`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => null);
      throw new Error(errorData?.detail || `Audio analysis failed with status ${res.status}`);
    }
    return res.json();
  }

  static async assessResponse(
    question: string,
    answer: string,
    role: string,
    questionId?: string,
    mode: 'text' | 'audio' = 'text',
    audioAnalysis?: AudioAnalysisResponse | null
  ): Promise<AssessResponse> {
    const res = await fetch(`${API_BASE_URL}/assess`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        question,
        answer,
        role,
        question_id: questionId,
        mode,
        audio_analysis: audioAnalysis,
      }),
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => null);
      throw new Error(errorData?.detail || `Assessment request failed with status ${res.status}`);
    }
    return res.json();
  }

  // ==================== PRISM Specific Endpoints ====================

  static async getRoles(): Promise<any[]> {
    const res = await fetch(`${API_BASE_URL}/roles`, { headers: this.getHeaders() });
    if (!res.ok) throw new Error('Failed to load roles');
    return res.json();
  }

  static async createRole(data: any): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/roles`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create role');
    return res.json();
  }

  static async draftRubric(data: { job_title: string; jd_text: string; scenario_type?: string }): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/roles/draft-rubric`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to draft rubric');
    return res.json();
  }

  static async createInvite(roleId: string, data: { candidate_email?: string; expiry_days?: number }): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/roles/${roleId}/invites`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create invite');
    return res.json();
  }

  static async getInvite(token: string): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/invites/${token}`);
    if (!res.ok) throw new Error('Failed to resolve invite');
    return res.json();
  }

  static async submitConsent(sessionId: string, data: any): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/consent`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to submit consent');
    return res.json();
  }

  static async getScenarios(): Promise<any[]> {
    const res = await fetch(`${API_BASE_URL}/scenarios`);
    if (!res.ok) throw new Error('Failed to fetch scenarios');
    return res.json();
  }

  static async runScenarioCode(sessionId: string, scenarioId: string, code: string): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/scenario/run`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ scenario_id: scenarioId, code }),
    });
    if (!res.ok) throw new Error('Failed to run code');
    return res.json();
  }

  static async chatPersona(sessionId: string, data: any): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/scenario/chat`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to step persona dialogue');
    return res.json();
  }

  static async logScenarioEvent(sessionId: string, eventType: string, payload: any = {}): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/events`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ event_type: eventType, payload, t_seconds: 0 }),
    });
    return res.ok;
  }

  static async submitContest(sessionId: string, dimension: string, timestampSeconds: number, reason: string): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/contests`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ dimension, timestamp_seconds: timestampSeconds, reason }),
    });
    if (!res.ok) throw new Error('Failed to submit contest');
    return res.json();
  }

  static async getReviewQueue(): Promise<any[]> {
    const res = await fetch(`${API_BASE_URL}/reviews/queue`, { headers: this.getHeaders() });
    if (!res.ok) throw new Error('Failed to load review queue');
    return res.json();
  }

  static async resolveReview(sessionId: string, data: any): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/reviews/${sessionId}/resolve`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to resolve review');
    return res.json();
  }

  static async getRecruiterScorecard(sessionId: string): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/interviews/${sessionId}/scorecard`, { headers: this.getHeaders() });
    if (!res.ok) throw new Error('Failed to load recruiter scorecard');
    return res.json();
  }

  static async getAgreementEvaluation(): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/eval/agreement`);
    if (!res.ok) throw new Error('Failed to load agreement metrics');
    return res.json();
  }

  static async exportCandidateData(): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/candidates/me/export`, { headers: this.getHeaders() });
    if (!res.ok) throw new Error('Failed to export candidate data');
    return res.json();
  }

  static async deleteCandidateData(): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/candidates/me/data`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to purge data');
    return res.json();
  }

  static async triggerMediaCleanup(): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/admin/media/cleanup`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to trigger media cleanup');
    return res.json();
  }

  static async getAuditLogs(): Promise<any[]> {
    const res = await fetch(`${API_BASE_URL}/admin/audit-logs`, { headers: this.getHeaders() });
    if (!res.ok) throw new Error('Failed to load audit logs');
    return res.json();
  }

  static async generateDemoFullInterview(trackId: string = 'bug_fixing'): Promise<{
    session_id: string;
    report_id: string;
    track_name: string;
    overall_score: number;
    message: string;
  }> {
    const res = await fetch(`${API_BASE_URL}/demo/generate-full-interview?track_id=${encodeURIComponent(trackId)}`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to generate full interview simulation');
    }
    return res.json();
  }

  // ==================== Mock Interview Practice Studio ====================

  static async getMockQuestions(): Promise<MockQuestionData[]> {
    const res = await fetch(`${API_BASE_URL}/mock-interview/questions`);
    if (!res.ok) throw new Error('Failed to load mock interview questions');
    return res.json();
  }

  static async assessMockAnswer(data: {
    question_id: string;
    transcript: string;
    audio_metrics?: any;
    video_features?: any;
    custom_question_text?: string;
  }): Promise<MockAssessResult> {
    const res = await fetch(`${API_BASE_URL}/mock-interview/assess`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.detail || 'Failed to assess mock interview answer');
    }
    return res.json();
  }

  // ==================== Repo & Resume Grounded Studio ====================

  static async getGroundedRepositories(): Promise<GroundedRepoData[]> {
    const res = await fetch(`${API_BASE_URL}/repo-grounding/projects`);
    if (!res.ok) throw new Error('Failed to load grounded repositories');
    return res.json();
  }

  static async parseCandidateResume(resumeText: string, repoId: string = 'repo_cache_engine'): Promise<{
    repo_id: string;
    repo_name: string;
    total_claims_detected: number;
    claims: ResumeClaimData[];
  }> {
    const res = await fetch(`${API_BASE_URL}/repo-grounding/parse-resume`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ resume_text: resumeText, repo_id: repoId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.detail || 'Failed to parse candidate resume');
    }
    return res.json();
  }

  static async uploadResumePdf(formData: FormData): Promise<{
    status: string;
    source_type: string;
    filename: string;
    detected_name: string;
    detected_skills: string[];
    claims: ResumeClaimData[];
    grounded_questions: GroundedQuestionData[];
    llm_provider?: string;
    llm_tier?: string;
    generation_time_ms?: number;
    code_ast?: any;
    pgvector_ready: boolean;
  }> {
    const res = await fetch(`${API_BASE_URL}/repo-grounding/upload-resume-pdf`, {
      method: 'POST',
      headers: this.getToken() ? { Authorization: `Bearer ${this.getToken()}` } : {},
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.detail || 'Failed to upload and parse resume PDF');
    }
    return res.json();
  }


  static async parseCustomRepo(data: {
    repo_name: string;
    primary_language: string;
    code_content: string;
    file_path?: string;
  }): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/repo-grounding/parse-repo`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        repo_name: data.repo_name,
        primary_language: data.primary_language,
        code_content: data.code_content,
        file_path: data.file_path || 'main.py',
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.detail || 'Failed to parse custom repository');
    }
    return res.json();
  }

  static async assessRepoGroundedAnswer(data: {
    question_id: string;
    candidate_answer: string;
    repo_id?: string;
  }): Promise<RepoGroundedAssessResult> {
    const res = await fetch(`${API_BASE_URL}/repo-grounding/assess`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.detail || 'Failed to evaluate repo grounded answer');
    }
    return res.json();
  }

  // ==================== Voice & Neural Speech ====================

  static async getAvailableVoices(): Promise<any[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/voice/voices`);
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('Could not fetch server voices:', e);
    }
    return [];
  }

  static getVoiceAudioUrl(text: string, voice: string = 'en-US-JennyNeural', rate: string = '+0%'): string {
    const params = new URLSearchParams({
      text,
      voice,
      rate
    });
    return `${API_BASE_URL}/voice/speak?${params.toString()}`;
  }

  // ==================== Invigilator / Demo Showcase ====================

  static async getInvigilatorShowcase(): Promise<any[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/demo/showcase`);
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('Could not fetch demo showcase:', e);
    }
    return [];
  }

  // ==================== Custom Interviews & Invite Links ====================

  static async extractContextDoc(file: File): Promise<{
    filename: string;
    text: string;
    chunks: string[];
    chunk_count: number;
  }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE_URL}/custom-interviews/extract-context`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to parse context document.');
    }
    return res.json();
  }

  static async createCustomInterview(data: {
    title: string;
    track: 'tech' | 'sales' | string;
    duration_minutes?: number;
    questions: Array<{
      stage: string;
      question_text: string;
      correct_answer: string;
      key_concepts?: string[];
      context_filename?: string;
      context_chunks?: string[];
    }>;
  }): Promise<{
    id: string;
    role_id: string;
    invite_code: string;
    invite_url: string;
    title: string;
    track: string;
    duration_minutes: number;
    questions_count: number;
    questions: any[];
    created_at: string;
  }> {
    const res = await fetch(`${API_BASE_URL}/custom-interviews`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to create custom interview.');
    }
    return res.json();
  }

  static async getCustomInterviews(track?: string): Promise<any[]> {
    try {
      const query = track ? `?track=${track}` : '';
      const res = await fetch(`${API_BASE_URL}/custom-interviews${query}`, {
        headers: this.getHeaders(),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('Failed to load custom interviews:', e);
    }
    return [];
  }

  static async lookupInviteCode(code: string): Promise<{
    valid: boolean;
    invite_code: string;
    role_id: string;
    title: string;
    track: string;
    track_id: string;
    duration_minutes: number;
    questions_count: number;
    stages: string[];
  }> {
    const res = await fetch(`${API_BASE_URL}/custom-interviews/by-code/${encodeURIComponent(code)}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Invite code '${code}' not found.`);
    }
    return res.json();
  }

  static async startCustomInterviewByInvite(data: {
    invite_code: string;
    candidate_name?: string;
    candidate_email?: string;
  }): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/custom-interviews/start`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to start interview by invite code.');
    }
    return res.json();
  }

  static async startDemoInterview(): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/custom-interviews/start-demo`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to start live demo interview.');
    }
    return res.json();
  }

  static async getCustomInterviewSubmissions(roleId: string): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/custom-interviews/${roleId}/submissions`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to load submissions.');
    }
    return res.json();
  }

  // ==================== JD-to-Rubric AI Generator ====================

  static async generateInterviewFromJD(data: {
    job_description: string;
    track?: 'tech' | 'sales';
    duration_minutes?: number;
  }): Promise<{
    title: string;
    track: string;
    duration_minutes: number;
    target_competencies: Array<{ name: string; target_score: number; weight: number }>;
    questions: Array<{
      stage: string;
      question_type: 'verbal' | 'coding_bug_fix' | 'coding_leetcode';
      question_text: string;
      correct_answer: string;
      key_concepts: string[];
      starter_code?: string;
      test_cases?: Array<{ input: string; expected_output: string }>;
    }>;
  }> {
    const res = await fetch(`${API_BASE_URL}/custom-interviews/generate-from-jd`, {
      method: 'POST',
      headers: this.getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to auto-generate interview from Job Description.');
    }
    return res.json();
  }
}

