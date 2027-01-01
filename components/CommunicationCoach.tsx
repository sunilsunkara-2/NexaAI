"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";

function cleanPlainText(text: string): string {
  return text
    .replace(/\*\*/g, "")
    .replace(/#{1,6}\s?/g, "")
    .replace(/[`*_>]/g, "")
    .trim();
}

export default function CommunicationCoach() {
  const recognitionRef = useRef<any>(null);
  const [mode, setMode] = useState<"Simple English" | "Grammar Focus" | "Strict Grammar">(
    "Simple English"
  );
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopListening();
    };
  }, []);

  function speakText(text: string, force = false) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speakerMuted && !force) return;
    stopListening();
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.96;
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

  async function handleGetQuestion() {
    setError("");
    setFeedback("");
    setAnswer("");
    stopSpeaking();
    setLoading(true);
    try {
      const data = await apiFetch("/careerpilot/communication-coach", {
        method: "POST",
        body: JSON.stringify({ mode, action: "start" }),
      });
      const q = cleanPlainText(data.question);
      setQuestion(q);
      speakText(q);
    } catch (err: any) {
      setError(err.message || "Failed to load question");
    } finally {
      setLoading(false);
    }
  }

  async function handleCheckAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!answer.trim()) return;
    stopListening();
    stopSpeaking();
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch("/careerpilot/communication-coach", {
        method: "POST",
        body: JSON.stringify({
          mode,
          question,
          user_answer: answer.trim(),
          action: "evaluate",
        }),
      });
      setFeedback(cleanPlainText(data.feedback));
    } catch (err: any) {
      setError(err.message || "Failed to check your answer");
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

      <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Daily Communication Coach</h2>
            <p className="text-xs text-slate-400">
              Practice speaking daily and get instant corrections based on your chosen style.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleMuteSpeaker}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                speakerMuted
                  ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
                  : "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
              }`}
            >
              {speakerMuted ? "AI Speaker: MUTED" : "AI Speaker: ON"}
            </button>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as typeof mode)}
              className="px-4 py-2 rounded-xl bg-slate-950/80 border border-cyan-500/40 text-cyan-300 text-xs font-semibold focus:outline-none"
            >
              <option value="Simple English">Simple English</option>
              <option value="Grammar Focus">Grammar Focus</option>
              <option value="Strict Grammar">Strict Grammar Rule</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGetQuestion}
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white text-xs font-semibold transition disabled:opacity-50"
        >
          {loading && !question ? "Loading..." : "Ask Me a Daily Question"}
        </button>

        {question && (
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Coach Question
              </span>
              <div className="flex gap-2">
                {isSpeaking && (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="px-3 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-xs font-semibold text-red-300 transition"
                  >
                    Stop AI Talking
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => speakText(question, true)}
                  className="text-xs text-slate-300 hover:text-cyan-300 transition"
                >
                  {isSpeaking ? "Speaking..." : "Speak Again"}
                </button>
              </div>
            </div>
            <p className="text-sm text-white leading-7">{question}</p>
          </div>
        )}

        <form onSubmit={handleCheckAnswer} className="space-y-4">
          <textarea
            rows={4}
            required
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Speak your answer using the mic or type it here..."
            className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-400"
          />
          <div className="flex flex-wrap gap-3">
            {!isListening ? (
              <button
                type="button"
                onClick={startListening}
                className="px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-semibold transition"
              >
                Speak Answer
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
              {loading ? "Checking..." : `Check with ${mode}`}
            </button>
          </div>
        </form>
      </div>

      {feedback && (
        <div className="bg-slate-900/75 border border-cyan-500/30 rounded-2xl p-6 space-y-2 shadow-xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Feedback ({mode})
          </span>
          <div className="text-sm text-slate-200 leading-7 whitespace-pre-line">{feedback}</div>
        </div>
      )}
    </div>
  );
}