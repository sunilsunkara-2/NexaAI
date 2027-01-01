"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";

function cleanPlainText(text: string): string {
  return text
    .replace(/\*\*/g, "")
    .replace(/#{1,6}\s?/g, "")
    .replace(/[`*_>]/g, "")
    .trim();
}

type PrepCategory = "DSA" | "Aptitude" | "LeetCode" | "HackerRank" | "Hackathon";

const TOPIC_MAP: Record<PrepCategory, string[]> = {
  DSA: [
    "Arrays & Hashing",
    "Two Pointers & Sliding Window",
    "Strings",
    "Linked Lists",
    "Stacks & Queues",
    "Trees & Graphs",
    "Dynamic Programming",
  ],
  LeetCode: [
    "Top Interview 150 (Arrays/Strings)",
    "Binary Search & Sorting",
    "Backtracking & Recursion",
    "Heaps & Priority Queues",
    "Graphs (BFS/DFS/Shortest Path)",
    "Dynamic Programming (1D & 2D)",
    "System Design / OOP",
  ],
  HackerRank: [
    "Problem Solving (Algorithms)",
    "SQL & Database Queries",
    "Python / Java Implementation",
    "String Manipulation & Regex",
    "Bit Manipulation & Math",
    "Data Structures (Trees/Tries)",
  ],
  Hackathon: [
    "AI / Generative AI Agents",
    "EdTech & Student Productivity",
    "FinTech & Personal Finance",
    "Climate / Sustainability Data",
    "HealthTech & Wellness",
    "Smart Campus / Local Business",
  ],
  Aptitude: [
    "Quantitative (Percentages, Ratios, Profit & Loss)",
    "Time, Speed, Distance & Work",
    "Probability & Permutations",
    "Logical Reasoning & Puzzles",
    "Data Interpretation",
    "Verbal Ability",
  ],
};

export default function DsaAptitudePrep() {
  const [category, setCategory] = useState<PrepCategory>("DSA");
  const [topic, setTopic] = useState(TOPIC_MAP.DSA[0]);
  const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");
  const [question, setQuestion] = useState("");
  const [userAnswer, setUserAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleCategoryChange(next: PrepCategory) {
    setCategory(next);
    setTopic(TOPIC_MAP[next][0]);
    setQuestion("");
    setUserAnswer("");
    setFeedback("");
  }

  async function handleGenerate() {
    setError("");
    setFeedback("");
    setUserAnswer("");
    setLoading(true);
    try {
      const data = await apiFetch("/careerpilot/prep/generate", {
        method: "POST",
        body: JSON.stringify({ category, topic, difficulty }),
      });
      setQuestion(cleanPlainText(data.question));
    } catch (err: any) {
      setError(err.message || "Failed to generate question");
    } finally {
      setLoading(false);
    }
  }

  async function handleEvaluate(e: React.FormEvent) {
    e.preventDefault();
    if (!question || !userAnswer.trim()) return;
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch("/careerpilot/prep/evaluate", {
        method: "POST",
        body: JSON.stringify({
          category,
          topic,
          question,
          user_answer: userAnswer.trim(),
        }),
      });
      setFeedback(cleanPlainText(data.feedback));
    } catch (err: any) {
      setError(err.message || "Failed to evaluate answer");
    } finally {
      setLoading(false);
    }
  }

  const topics = TOPIC_MAP[category];

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              DSA, LeetCode, HackerRank, Hackathon & Aptitude Prep
            </h2>
            <p className="text-xs text-slate-400">
              Generate real coding, SQL, hackathon, and aptitude prompts with instant evaluation.
            </p>
          </div>
          <div className="flex flex-wrap p-1 rounded-xl bg-slate-950/80 border border-slate-800 gap-1 w-fit">
            {(["DSA", "LeetCode", "HackerRank", "Hackathon", "Aptitude"] as PrepCategory[]).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    category === cat
                      ? "bg-gradient-to-r from-cyan-500 to-indigo-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400"
          >
            {topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
            className="px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400"
          >
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white text-xs font-semibold transition disabled:opacity-50"
        >
          {loading && !question ? "Generating..." : `Generate ${category} Question`}
        </button>

        {question && (
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
              {category} Practice Prompt
            </span>
            <p className="text-sm text-white leading-7 whitespace-pre-line">{question}</p>
          </div>
        )}

        {question && (
          <form onSubmit={handleEvaluate} className="space-y-4">
            <textarea
              rows={6}
              required
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder={
                category === "Hackathon"
                  ? "Describe your MVP idea, architecture, tech stack, and pitch..."
                  : category === "Aptitude"
                  ? "Write your step-by-step calculation and final answer..."
                  : "Write your approach, pseudocode, SQL query, or full code here..."
              }
              className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm font-mono focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={loading || !userAnswer.trim()}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-semibold transition disabled:opacity-50"
            >
              {loading ? "Evaluating..." : "Check Solution & Get Feedback"}
            </button>
          </form>
        )}
      </div>

      {feedback && (
        <div className="bg-slate-900/75 border border-emerald-500/40 rounded-2xl p-6 space-y-2 shadow-xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Evaluation & Feedback ({category})
          </span>
          <div className="text-sm text-slate-200 leading-7 whitespace-pre-line">{feedback}</div>
        </div>
      )}
    </div>
  );
}