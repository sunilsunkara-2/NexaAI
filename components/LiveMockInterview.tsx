"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";

interface QAItem {
  question: string;
  answer: string;
}

function cleanPlainText(text: string): string {
  return text
    .replace(/\*\*/g, "")
    .replace(/#{1,6}\s?/g, "")
    .replace(/[`*_>]/g, "")
    .trim();
}

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function LiveMockInterview() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<any>(null);

  const [role, setRole] = useState("Software Developer");
  const [interviewType, setInterviewType] = useState("Technical");
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState("");

  const [sessionActive, setSessionActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(45 * 60);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [history, setHistory] = useState<QAItem[]>([]);

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [finalReport, setFinalReport] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      stopCamera();
      stopSpeaking();
      stopListening();
    };
  }, []);

  useEffect(() => {
    if (!sessionActive) return;
    if (secondsLeft <= 0) {
      handleEndInterview();
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [sessionActive, secondsLeft]);

  async function startCamera() {
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOn(true);
    } catch (err: any) {
      setCameraError(err?.message || "Camera access denied. Allow webcam permission in your browser.");
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }

  function speakText(text: string, force = false) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speakerMuted && !force) return;
    stopListening();
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.98;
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

  function toggleMuteSpeaker() {
    setSpeakerMuted((prev) => {
      const next = !prev;
      if (next) stopSpeaking();
      return next;
    });
  }

  function startListening() {
    setError("");
    stopSpeaking();
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser. Use Chrome or Edge.");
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
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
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

  async function handleStartSession(e: React.FormEvent) {
    e.preventDefault();
    if (!role.trim()) return;
    setError("");
    setFinalReport("");
    setHistory([]);
    setAnswer("");
    setLoading(true);
    try {
      const data = await apiFetch("/careerpilot/mock-interview/next", {
        method: "POST",
        body: JSON.stringify({
          role: role.trim(),
          interview_type: interviewType,
          history: [],
        }),
      });
      setCurrentQuestion(data.question);
      setSecondsLeft(45 * 60);
      setSessionActive(true);
      if (!cameraOn) await startCamera();
      speakText(data.question);
    } catch (err: any) {
      setError(err.message || "Failed to start interview");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitAndNext(e: React.FormEvent) {
    e.preventDefault();
    if (!currentQuestion || !answer.trim()) return;
    stopListening();
    stopSpeaking();
    setError("");
    setLoading(true);
    const updatedHistory = [...history, { question: currentQuestion, answer: answer.trim() }];
    setHistory(updatedHistory);
    setAnswer("");
    try {
      const data = await apiFetch("/careerpilot/mock-interview/next", {
        method: "POST",
        body: JSON.stringify({
          role: role.trim(),
          interview_type: interviewType,
          history: updatedHistory,
        }),
      });
      setCurrentQuestion(data.question);
      speakText(data.question);
    } catch (err: any) {
      setError(err.message || "Failed to generate next question");
    } finally {
      setLoading(false);
    }
  }

  async function handleEndInterview() {
    stopListening();
    stopSpeaking();
    setSessionActive(false);
    const finalHistory =
      currentQuestion && answer.trim()
        ? [...history, { question: currentQuestion, answer: answer.trim() }]
        : history;

    if (finalHistory.length === 0) {
      setError("Answer at least one question before ending the interview.");
      return;
    }

    setHistory(finalHistory);
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch("/careerpilot/mock-interview/final-evaluate", {
        method: "POST",
        body: JSON.stringify({
          role: role.trim(),
          interview_type: interviewType,
          history: finalHistory,
        }),
      });
      setFinalReport(cleanPlainText(data.report));
      setCurrentQuestion("");
      setAnswer("");
    } catch (err: any) {
      setError(err.message || "Failed to evaluate interview");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Candidate Camera</h3>
            <div className="flex items-center gap-2">
              {sessionActive && (
                <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {formatTimer(secondsLeft)}
                </span>
              )}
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
                Camera will turn on automatically when the 45-minute interview starts.
              </p>
            )}
          </div>
          {cameraError && <p className="text-xs text-red-400">{cameraError}</p>}
          <div className="flex flex-wrap gap-3">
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

            <button
              type="button"
              onClick={toggleMuteSpeaker}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                speakerMuted
                  ? "bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30"
                  : "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
              }`}
            >
              {speakerMuted ? "AI Speaker: MUTED" : "AI Speaker: ON"}
            </button>
          </div>
        </div>

        <form
          onSubmit={handleStartSession}
          className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-white">45-Minute Adaptive AI Interview</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Target Role</label>
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                disabled={sessionActive}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-purple-400 disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Interview Type</label>
              <select
                value={interviewType}
                onChange={(e) => setInterviewType(e.target.value)}
                disabled={sessionActive}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-purple-400 disabled:opacity-60"
              >
                <option value="Technical">Technical</option>
                <option value="HR">HR</option>
                <option value="Communication">Communication</option>
              </select>
            </div>
          </div>

          {!sessionActive ? (
            <button
              type="submit"
              disabled={loading}
              className="w-full px-5 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-semibold text-sm transition disabled:opacity-50"
            >
              {loading ? "Starting..." : "Start 45-Min Adaptive Interview"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleEndInterview}
              disabled={loading}
              className="w-full px-5 py-3 rounded-xl bg-gradient-to-r from-rose-500 to-orange-600 hover:from-rose-400 hover:to-orange-500 text-white font-semibold text-sm transition disabled:opacity-50"
            >
              {loading ? "Evaluating..." : "End Interview & Get Marks"}
            </button>
          )}

          <p className="text-xs text-slate-500">
            Answered so far: {history.length} questions. Each next question adapts to your previous answer.
          </p>
        </form>
      </div>

      {sessionActive && currentQuestion && (
        <div className="bg-slate-900/75 border border-purple-500/30 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-400">
              Question {history.length + 1} ({interviewType})
            </span>
            <div className="flex flex-wrap gap-2">
              {isSpeaking && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-xs font-semibold text-red-300 transition"
                >
                  Stop AI Talking
                </button>
              )}
              <button
                type="button"
                onClick={toggleMuteSpeaker}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  speakerMuted
                    ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {speakerMuted ? "Unmute Speaker" : "Mute Speaker"}
              </button>
              <button
                type="button"
                onClick={() => speakText(currentQuestion, true)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-cyan-300 transition"
              >
                {isSpeaking ? "Speaking..." : "Repeat Question Aloud"}
              </button>
            </div>
          </div>

          <p className="text-base text-white font-medium leading-7">{currentQuestion}</p>

          <form onSubmit={handleSubmitAndNext} className="space-y-4">
            <textarea
              rows={4}
              required
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Speak your answer or type it here..."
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
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-semibold transition disabled:opacity-50"
              >
                {loading ? "Generating Next..." : "Submit & Next Question"}
              </button>
            </div>
          </form>
        </div>
      )}

      {finalReport && (
        <div className="bg-slate-900/75 border border-emerald-500/40 rounded-2xl p-6 space-y-2 shadow-xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Final Interview Marks & Improvement Report
          </span>
          <div className="text-sm text-slate-200 leading-7 whitespace-pre-line">
            {finalReport}
          </div>
        </div>
      )}
    </div>
  );
}