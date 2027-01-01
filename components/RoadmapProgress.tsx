"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

interface Milestone {
  week: number;
  title: string;
  focus: string;
  tasks: string[];
  completed: boolean;
}

interface RoadmapDoc {
  id: string;
  target_role: string;
  weeks: number;
  hours_per_day: number;
  milestones: Milestone[];
  created_at: string;
}

interface PrepStats {
  total_practiced: number;
  dsa_solved: number;
  aptitude_solved: number;
  resumes_saved: number;
}

export default function RoadmapProgress() {
  const [stats, setStats] = useState<PrepStats>({
    total_practiced: 0,
    dsa_solved: 0,
    aptitude_solved: 0,
    resumes_saved: 0,
  });
  const [roadmap, setRoadmap] = useState<RoadmapDoc | null>(null);
  const [targetRole, setTargetRole] = useState("Software Developer");
  const [weeks, setWeeks] = useState(8);
  const [hoursPerDay, setHoursPerDay] = useState(2);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [statsRes, roadmapRes] = await Promise.all([
        apiFetch("/careerpilot/prep/stats"),
        apiFetch("/careerpilot/roadmap"),
      ]);
      setStats(statsRes);
      if (roadmapRes?.roadmap) {
        setRoadmap(roadmapRes.roadmap);
        setTargetRole(roadmapRes.roadmap.target_role || "Software Developer");
      }
    } catch {
    }
  }

  async function handleGenerateRoadmap(e: React.FormEvent) {
    e.preventDefault();
    if (!targetRole.trim()) return;
    setError("");
    setLoading(true);
    try {
      const doc = await apiFetch("/careerpilot/roadmap/generate", {
        method: "POST",
        body: JSON.stringify({
          target_role: targetRole.trim(),
          weeks: Number(weeks),
          hours_per_day: Number(hoursPerDay),
        }),
      });
      setRoadmap(doc);
    } catch (err: any) {
      setError(err.message || "Failed to generate roadmap");
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleMilestone(index: number) {
    if (!roadmap) return;
    const nextVal = !roadmap.milestones[index].completed;
    setRoadmap((prev) => {
      if (!prev) return prev;
      const updated = [...prev.milestones];
      updated[index] = { ...updated[index], completed: nextVal };
      return { ...prev, milestones: updated };
    });
    try {
      await apiFetch("/careerpilot/roadmap/toggle", {
        method: "PATCH",
        body: JSON.stringify({
          roadmap_id: roadmap.id,
          week_index: index,
          completed: nextVal,
        }),
      });
    } catch {
      loadData();
    }
  }

  const completedCount = roadmap
    ? roadmap.milestones.filter((m) => m.completed).length
    : 0;
  const progressPct =
    roadmap && roadmap.milestones.length > 0
      ? Math.round((completedCount / roadmap.milestones.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Progress Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Practiced", value: stats.total_practiced, color: "text-cyan-300" },
          { label: "DSA Solved", value: stats.dsa_solved, color: "text-emerald-300" },
          { label: "Aptitude Solved", value: stats.aptitude_solved, color: "text-purple-300" },
          { label: "Saved Resumes", value: stats.resumes_saved, color: "text-amber-300" },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5"
          >
            <p className="text-xs text-slate-400">{item.label}</p>
            <p className={`text-2xl font-bold mt-1 ${item.color}`}>{item.value}</p>
          </div>
        ))}
      </div>

      {/* Generator Form */}
      <form
        onSubmit={handleGenerateRoadmap}
        className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4"
      >
        <h2 className="text-lg font-semibold text-white">Generate Learning Roadmap</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Target Role"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400"
          />
          <input
            type="number"
            min={2}
            max={24}
            value={weeks}
            onChange={(e) => setWeeks(Number(e.target.value))}
            className="px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400"
            title="Weeks"
          />
          <input
            type="number"
            min={1}
            max={12}
            value={hoursPerDay}
            onChange={(e) => setHoursPerDay(Number(e.target.value))}
            className="px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-400"
            title="Hours per day"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white text-xs font-semibold transition disabled:opacity-50"
        >
          {loading ? "Generating Roadmap..." : "Create / Refresh Roadmap"}
        </button>
      </form>

      {/* Active Roadmap */}
      {roadmap && (
        <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-white">
                {roadmap.target_role} — {roadmap.weeks}-Week Plan
              </h3>
              <p className="text-xs text-slate-400">
                {completedCount} of {roadmap.milestones.length} weeks completed ({progressPct}%)
              </p>
            </div>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              {progressPct}% Done
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="space-y-3">
            {roadmap.milestones.map((m, idx) => (
              <div
                key={m.week}
                className={`p-4 rounded-xl border transition ${
                  m.completed
                    ? "bg-emerald-500/5 border-emerald-500/30"
                    : "bg-slate-950/70 border-slate-800"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={Boolean(m.completed)}
                    onChange={() => handleToggleMilestone(idx)}
                    className="mt-1 h-4 w-4 rounded accent-emerald-500 cursor-pointer"
                  />
                  <div className="space-y-1 flex-1">
                    <p
                      className={`text-sm font-semibold ${
                        m.completed ? "line-through text-slate-400" : "text-white"
                      }`}
                    >
                      Week {m.week}: {m.title}
                    </p>
                    <p className="text-xs text-slate-400">{m.focus}</p>
                    {m.tasks && m.tasks.length > 0 && (
                      <ul className="list-disc list-inside text-xs text-slate-300 pt-1 space-y-0.5">
                        {m.tasks.map((t, ti) => (
                          <li key={ti}>{t}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}