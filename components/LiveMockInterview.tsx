"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";

interface LiveMockInterviewProps {
  onResult?: (agent: string, text: string) => void;
}

function cleanPlainText(text: string): string {
  return text
    .replace(/\*\*/g, "")
    .replace(/#{1,6}\s?/g, "")
    .replace(/[`*_>]/g, "")
    .trim();
}

export default function LiveMockInterview({ onResult }: LiveMockInterviewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<any>(null);

  const [role, setRole] = useState("Software Developer");
  const [interviewType, setInterviewType] = useState("Technical");
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState("");

  const [interviewId, setInterviewId] = useState("");
  const [questions, setQuestions] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      stopCamera();
      stopSpeaking();
      stopListening();
    };
  }, []);

  async function startCamera() {
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraOn(true);
    } catch (err: any) {
      setCameraError(
        err?.message || "Camera access denied. Allow webcam permission in your browser."
      );
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
  }

  function speakQuestion(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.98;
    utterance.pitch = 1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  function stopSpeaking() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }

  function startListening() {
    setError("");
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser. Please use Chrome or Edge.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + " ";
      }
      setAnswer(transcript.trim());
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }

  function stopListening() {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
  }

  function parseQuestions(raw: string): string[] {
    const cleaned = cleanPlainText(raw);
    const lines = cleaned
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 5);
    return lines.length > 0 ? lines : [cleaned];
  }

  async function handleStartInterview(e: React.FormEvent) {
    e.preventDefault();
    if (!role.trim()) return;
    setError("");
    setFeedback("");
    setAnswer("");
    setLoading(true);
    try {
      const data = await apiFetch("/careerpilot/mock-interview/start", {
        method: "POST",
        body: JSON.stringify({
          role: role.trim(),
          interview_type: interviewType,
        }),
      });
      setInterviewId(data.interview_id);
      const parsed = parseQuestions(data.questions);
      setQuestions(parsed);
      setCurrentIndex(0);
      if (!cameraOn) {
        await startCamera();
      }
      if (parsed[0]) {
        speakQuestion(parsed[0]);
      }
    } catch (err: any) {
      setError(err.message || "Failed to start mock interview");
    } finally {
      setLoading(false);
    }
  }

  async function handleEvaluateAnswer(e: React.FormEvent) {
    e.preventDefault();
    const currentQ = questions[currentIndex];
    if (!currentQ || !answer.trim()) return;
    stopListening();
    stopSpeaking();
    setError("");
    setFeedback("");
    setLoading(true);
    try {
      const data = await apiFetch("/careerpilot/mock-interview/evaluate", {
        method: "POST",
        body: JSON.stringify({
          interview_id: interviewId || null,
          role: role.trim(),
          question: currentQ,
          answer: answer.trim(),
        }),
      });
      const cleaned = cleanPlainText(data.feedback);
      setFeedback(cleaned);
      if (onResult) onResult(data.agent, cleaned);
    } catch (err: any) {
      setError(err.message || "Failed to evaluate answer");
    } finally {
      setLoading(false);
    }
  }

  function handleNextQuestion() {
    stopListening();
    stopSpeaking();
    setAnswer("");
    setFeedback("");
    const next = currentIndex + 1;
    if (next < questions.length) {
      setCurrentIndex(next);
      speakQuestion(questions[next]);
    }
  }

  const activeQuestion = questions[currentIndex];

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Webcam Panel */}
        <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Candidate Camera</h3>
            <span
              className={`text-xs px-2.5 py-1 rounded-full ${
                cameraOn
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              {cameraOn ? "Camera Live" : "Camera Off"}
            </span>
          </div>

          <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover scale-x-[-1] ${cameraOn ? "block" : "hidden"}`}
            />
            {!cameraOn && (
              <p className="text-xs text-slate-500 px-4 text-center">
                Click Start Camera to enable your webcam for the mock interview.
              </p>
            )}
          </div>

          {cameraError && <p className="text-xs text-red-400">{cameraError}</p>}

          <div className="flex gap-3">
            {!cameraOn ? (
              <button
                type="button"
                onClick={startCamera}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
              >
                Start Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition"
              >
                Stop Camera
              </button>
            )}
          </div>
        </div>

        {/* Interview Setup Panel */}
        <form
          onSubmit={handleStartInterview}
          className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-white">Start AI Mock Interview</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Target Role</label>
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g., Software Engineer"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Interview Type</label>
              <select
                value={interviewType}
                onChange={(e) => setInterviewType(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-purple-400"
              >
                <option value="Technical">Technical</option>
                <option value="HR">HR</option>
                <option value="Behavioral">Behavioral</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full px-5 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-semibold text-sm transition disabled:opacity-50"
          >
            {loading && questions.length === 0
              ? "Preparing Interview..."
              : "Start Live Interview (Camera + AI Voice)"}
          </button>

          <p className="text-xs text-slate-500">
            The AI will turn on your webcam, generate 5 questions, and read each question aloud. Answer by voice or by typing.
          </p>
        </form>
      </div>

      {/* Active Question & Voice Answer Panel */}
      {activeQuestion && (
        <div className="bg-slate-900/75 border border-purple-500/30 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-400">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => speakQuestion(activeQuestion)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-cyan-300 transition"
              >
                {isSpeaking ? "Speaking..." : "Read Question Aloud"}
              </button>
              {currentIndex + 1 < questions.length && (
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 text-xs text-indigo-300 transition"
                >
                  Next Question
                </button>
              )}
            </div>
          </div>

          <p className="text-base text-white font-medium leading-7">{activeQuestion}</p>

          <form onSubmit={handleEvaluateAnswer} className="space-y-4">
            <textarea
              rows={4}
              required
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Speak your answer using the mic button or type it here..."
              className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-400"
            />

            <div className="flex flex-wrap gap-3">
              {!isListening ? (
                <button
                  type="button"
                  onClick={startListening}
                  className="px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-semibold transition"
                >
                  Start Voice Answer
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopListening}
                  className="px-4 py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-300 text-xs font-semibold transition"
                >
                  Stop Recording
                </button>
              )}

              <button
                type="submit"
                disabled={loading || !answer.trim()}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-xs font-semibold transition disabled:opacity-50"
              >
                {loading ? "Evaluating..." : "Submit and Evaluate Answer"}
              </button>
            </div>
          </form>

          {feedback && (
            <div className="border-t border-slate-800 pt-4 space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                AI Evaluation Feedback
              </span>
              <div className="text-sm text-slate-200 leading-7 whitespace-pre-line">
                {feedback}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}