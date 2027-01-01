"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { apiFetch, clearToken, getToken } from "@/lib/api";

interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
}

interface ChatItem {
  id: string;
  message: string;
  reply: string;
  created_at: string;
}

interface SavedPdf {
  pdf_id: string;
  filename: string;
  page_count: number;
  chunk_count: number;
  created_at: string;
}

interface RagSource {
  filename: string;
  page: number;
  pdf_id: string;
  score: number;
}

function cleanPlainText(text: string): string {
  return text
    .replace(/\*\*/g, "")
    .replace(/#{1,6}\s?/g, "")
    .replace(/[`*_>]/g, "")
    .trim();
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"chat" | "pdf" | "tasks" | "careerpilot">("chat");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [taskLoading, setTaskLoading] = useState(false);

  const [chatInput, setChatInput] = useState("");
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  const [savedPdfs, setSavedPdfs] = useState<SavedPdf[]>([]);
  const [selectedPdfId, setSelectedPdfId] = useState<string>("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  const [pdfQuestion, setPdfQuestion] = useState("");
  const [pdfAnswer, setPdfAnswer] = useState("");
  const [ragSources, setRagSources] = useState<RagSource[]>([]);
  const [pdfLoading, setPdfLoading] = useState(false);

  // CareerPilot AI state
  const [cpSubTab, setCpSubTab] = useState<"ask" | "profile" | "resume" | "skillgap" | "interview">("ask");
  const [cpLoading, setCpLoading] = useState(false);
  const [cpAgentName, setCpAgentName] = useState("");
  const [cpResult, setCpResult] = useState("");
  const [cpAskInput, setCpAskInput] = useState("");

  const [cpDegree, setCpDegree] = useState("B.Tech");
  const [cpGradYear, setCpGradYear] = useState(2027);
  const [cpSkills, setCpSkills] = useState("");
  const [cpProjects, setCpProjects] = useState("");
  const [cpInterests, setCpInterests] = useState("");
  const [cpTargetRole, setCpTargetRole] = useState("");
  const [cpProfileMsg, setCpProfileMsg] = useState("");

  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeJd, setResumeJd] = useState("");

  const [gapRole, setGapRole] = useState("");
  const [gapSkills, setGapSkills] = useState("");

  const [interviewRole, setInterviewRole] = useState("");
  const [interviewType, setInterviewType] = useState("Technical");
  const [interviewId, setInterviewId] = useState("");
  const [interviewQuestions, setInterviewQuestions] = useState("");
  const [evalQuestion, setEvalQuestion] = useState("");
  const [evalAnswer, setEvalAnswer] = useState("");

  const [error, setError] = useState("");

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push("/login");
      return;
    }

    const storedUser = localStorage.getItem("nexaai_user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        setUser(null);
      }
    }

    loadTasks();
    loadChatHistory();
    loadSavedPdfs();
    loadCareerProfile();
  }, [router]);

  async function loadTasks() {
    try {
      const data = await apiFetch("/tasks/");
      setTasks(data);
    } catch (err: any) {
      setError(err.message || "Failed to load tasks");
    }
  }

  async function loadSavedPdfs() {
    try {
      const data = await apiFetch("/ai/pdfs");
      setSavedPdfs(data);
    } catch {
    }
  }

  async function loadChatHistory() {
    try {
      const data = await apiFetch("/ai/history");
      setChats(data);
    } catch {
    }
  }

  async function loadCareerProfile() {
    try {
      const data = await apiFetch("/careerpilot/profile");
      if (data.profile) {
        setCpDegree(data.profile.degree || "B.Tech");
        setCpGradYear(data.profile.graduation_year || 2027);
        setCpSkills((data.profile.skills || []).join(", "));
        setCpProjects(data.profile.projects || "");
        setCpInterests(data.profile.interests || "");
        setCpTargetRole(data.profile.target_role || "");
      }
    } catch {
    }
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    setError("");
    setTaskLoading(true);
    try {
      const created = await apiFetch("/tasks/", {
        method: "POST",
        body: JSON.stringify({
          title: newTaskTitle.trim(),
          description: newTaskDesc.trim(),
        }),
      });
      setTasks((prev) => [created, ...prev]);
      setNewTaskTitle("");
      setNewTaskDesc("");
    } catch (err: any) {
      setError(err.message || "Failed to create task");
    } finally {
      setTaskLoading(false);
    }
  }

  async function handleToggleTask(task: Task) {
    setError("");
    try {
      const updated = await apiFetch(`/tasks/${task.id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: task.title,
          description: task.description || "",
          completed: !task.completed,
        }),
      });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    } catch (err: any) {
      setError(err.message || "Failed to update task");
    }
  }

  async function handleDeleteTask(taskId: string) {
    setError("");
    try {
      await apiFetch(`/tasks/${taskId}`, { method: "DELETE" });
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (err: any) {
      setError(err.message || "Failed to delete task");
    }
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setError("");
    setChatLoading(true);
    const message = chatInput.trim();
    setChatInput("");

    try {
      const data = await apiFetch("/ai/chat", {
        method: "POST",
        body: JSON.stringify({ message }),
      });
      setChats((prev) => [
        {
          id: Date.now().toString(),
          message,
          reply: data.reply,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    } catch (err: any) {
      setError(err.message || "AI chat failed");
    } finally {
      setChatLoading(false);
    }
  }

  async function handleUploadPdf(e: React.FormEvent) {
    e.preventDefault();
    if (!pdfFile) return;
    setError("");
    setUploadMessage("");
    setUploadLoading(true);

    const formData = new FormData();
    formData.append("file", pdfFile);

    try {
      const data = await apiFetch("/ai/upload-pdf", {
        method: "POST",
        body: formData,
      });
      setUploadMessage(`Saved ${data.filename} (${data.pages} pages, ${data.chunks} chunks)`);
      setPdfFile(null);
      setSelectedPdfId(data.pdf_id);
      await loadSavedPdfs();
    } catch (err: any) {
      setError(err.message || "PDF upload failed");
    } finally {
      setUploadLoading(false);
    }
  }

  async function handleDeletePdf(pdfId: string) {
    setError("");
    setUploadMessage("");
    try {
      await apiFetch(`/ai/pdfs/${pdfId}`, { method: "DELETE" });
      setSavedPdfs((prev) => prev.filter((p) => p.pdf_id !== pdfId));
      if (selectedPdfId === pdfId) {
        setSelectedPdfId("");
      }
      setPdfAnswer("");
      setRagSources([]);
    } catch (err: any) {
      setError(err.message || "Failed to delete PDF");
    }
  }

  async function handleRagSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pdfQuestion.trim()) return;
    setError("");
    setPdfLoading(true);
    setPdfAnswer("");
    setRagSources([]);

    try {
      const data = await apiFetch("/ai/rag-qa", {
        method: "POST",
        body: JSON.stringify({
          question: pdfQuestion.trim(),
          pdf_id: selectedPdfId || null,
        }),
      });
      setPdfAnswer(data.answer);
      setRagSources(data.sources || []);
    } catch (err: any) {
      setError(err.message || "RAG query failed");
    } finally {
      setPdfLoading(false);
    }
  }

  // CareerPilot AI handlers
  async function handleCpAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!cpAskInput.trim()) return;
    setError("");
    setCpLoading(true);
    setCpResult("");
    setCpAgentName("");
    try {
      const data = await apiFetch("/careerpilot/ask", {
        method: "POST",
        body: JSON.stringify({ message: cpAskInput.trim() }),
      });
      setCpAgentName(data.agent);
      setCpResult(data.reply);
    } catch (err: any) {
      setError(err.message || "CareerPilot request failed");
    } finally {
      setCpLoading(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCpProfileMsg("");
    setCpLoading(true);
    try {
      await apiFetch("/careerpilot/profile", {
        method: "POST",
        body: JSON.stringify({
          degree: cpDegree.trim(),
          graduation_year: Number(cpGradYear),
          skills: cpSkills.split(",").map((s) => s.trim()).filter(Boolean),
          projects: cpProjects.trim(),
          interests: cpInterests.trim(),
          target_role: cpTargetRole.trim(),
        }),
      });
      setCpProfileMsg("Career profile saved successfully.");
    } catch (err: any) {
      setError(err.message || "Failed to save profile");
    } finally {
      setCpLoading(false);
    }
  }

  async function handleAnalyzeResume(e: React.FormEvent) {
    e.preventDefault();
    if (!resumeFile) return;
    setError("");
    setCpLoading(true);
    setCpResult("");
    setCpAgentName("");
    const formData = new FormData();
    formData.append("file", resumeFile);
    formData.append("job_description", resumeJd);
    try {
      const data = await apiFetch("/careerpilot/analyze-resume", {
        method: "POST",
        body: formData,
      });
      setCpAgentName(data.agent);
      setCpResult(data.analysis);
    } catch (err: any) {
      setError(err.message || "Resume analysis failed");
    } finally {
      setCpLoading(false);
    }
  }

  async function handleSkillGap(e: React.FormEvent) {
    e.preventDefault();
    if (!gapRole.trim()) return;
    setError("");
    setCpLoading(true);
    setCpResult("");
    setCpAgentName("");
    try {
      const skillsArray = gapSkills.split(",").map((s) => s.trim()).filter(Boolean);
      const data = await apiFetch("/careerpilot/skill-gap", {
        method: "POST",
        body: JSON.stringify({
          target_role: gapRole.trim(),
          current_skills: skillsArray.length ? skillsArray : null,
        }),
      });
      setCpAgentName(data.agent);
      setCpResult(data.reply);
    } catch (err: any) {
      setError(err.message || "Skill gap analysis failed");
    } finally {
      setCpLoading(false);
    }
  }

  async function handleStartInterview(e: React.FormEvent) {
    e.preventDefault();
    if (!interviewRole.trim()) return;
    setError("");
    setCpLoading(true);
    setInterviewQuestions("");
    setCpResult("");
    setCpAgentName("");
    try {
      const data = await apiFetch("/careerpilot/mock-interview/start", {
        method: "POST",
        body: JSON.stringify({
          role: interviewRole.trim(),
          interview_type: interviewType,
        }),
      });
      setInterviewId(data.interview_id);
      setInterviewQuestions(data.questions);
      setCpAgentName(data.agent);
    } catch (err: any) {
      setError(err.message || "Failed to start mock interview");
    } finally {
      setCpLoading(false);
    }
  }

  async function handleEvaluateAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!evalQuestion.trim() || !evalAnswer.trim()) return;
    setError("");
    setCpLoading(true);
    setCpResult("");
    try {
      const data = await apiFetch("/careerpilot/mock-interview/evaluate", {
        method: "POST",
        body: JSON.stringify({
          interview_id: interviewId || null,
          role: interviewRole.trim() || "Software Engineer",
          question: evalQuestion.trim(),
          answer: evalAnswer.trim(),
        }),
      });
      setCpAgentName(data.agent);
      setCpResult(data.feedback);
    } catch (err: any) {
      setError(err.message || "Failed to evaluate answer");
    } finally {
      setCpLoading(false);
    }
  }

  function handleLogout() {
    clearToken();
    router.push("/login");
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100">
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-10">
        <div className="rounded-2xl bg-slate-900/70 backdrop-blur-md border border-slate-800/80 shadow-2xl p-6 sm:p-8 mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-white via-cyan-200 to-indigo-300 bg-clip-text text-transparent">
              Welcome back{user?.name ? `, ${user.name}` : ""}
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Your workspace for tasks, AI chat, PDF RAG search, and CareerPilot AI.
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="px-5 py-2.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-sm font-medium text-slate-200 transition self-start sm:self-auto"
          >
            Log Out
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="inline-flex flex-wrap p-1.5 rounded-2xl bg-slate-900/90 border border-slate-800 mb-8 gap-1">
          {[
            { id: "chat", label: "AI Chat" },
            { id: "pdf", label: "PDF Q&A" },
            { id: "tasks", label: "Tasks" },
            { id: "careerpilot", label: "CareerPilot AI" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as "chat" | "pdf" | "tasks" | "careerpilot");
                setError("");
              }}
              className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition ${
                activeTab === tab.id
                  ? "bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-lg shadow-cyan-500/20"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/60"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "tasks" && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddTask}
              className="bg-slate-900/75 backdrop-blur-md border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row gap-3 shadow-xl"
            >
              <input
                type="text"
                required
                placeholder="New task title..."
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
              />
              <input
                type="text"
                placeholder="Short description (optional)"
                value={newTaskDesc}
                onChange={(e) => setNewTaskDesc(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
              />
              <button
                type="submit"
                disabled={taskLoading}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-semibold text-sm transition disabled:opacity-50"
              >
                {taskLoading ? "Adding..." : "Add Task"}
              </button>
            </form>

            <div className="space-y-3">
              {tasks.length === 0 ? (
                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-sm">
                  No tasks yet. Add your first task above.
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className="bg-slate-900/75 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-5 flex items-center justify-between gap-4 transition"
                  >
                    <div className="flex items-start gap-4">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => handleToggleTask(task)}
                        className="mt-1 h-4 w-4 rounded accent-emerald-500 cursor-pointer"
                      />
                      <div>
                        <p className={`font-medium ${task.completed ? "line-through text-slate-500" : "text-white"}`}>
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="text-sm text-slate-400 mt-0.5">{task.description}</p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-400 hover:bg-red-500/10 transition"
                    >
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "chat" && (
          <div className="space-y-6">
            <form
              onSubmit={handleSendChat}
              className="bg-slate-900/75 backdrop-blur-md border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row gap-3 shadow-xl"
            >
              <input
                type="text"
                required
                placeholder="Ask NexaAI anything..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="px-7 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-sm transition disabled:opacity-50"
              >
                {chatLoading ? "Thinking..." : "Send"}
              </button>
            </form>

            <div className="space-y-4">
              {chats.length === 0 ? (
                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-sm">
                  No conversations yet. Ask a question above to get clean point-by-point answers.
                </div>
              ) : (
                chats.map((chat) => (
                  <div
                    key={chat.id}
                    className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-lg"
                  >
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        You
                      </span>
                      <p className="text-white mt-1.5 font-medium">{chat.message}</p>
                    </div>
                    <div className="border-t border-slate-800 pt-4">
                      <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                        NexaAI
                      </span>
                      <div className="mt-2 text-sm text-slate-200 leading-7 whitespace-pre-line">
                        {cleanPlainText(chat.reply)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "pdf" && (
          <div className="space-y-6">
            <form
              onSubmit={handleUploadPdf}
              className="bg-slate-900/75 backdrop-blur-md border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl"
            >
              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Upload PDF to Library
                  </label>
                  <input
                    type="file"
                    accept=".pdf"
                    required
                    onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-slate-300 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-indigo-500/20 file:text-indigo-300 hover:file:bg-indigo-500/30"
                  />
                </div>
                <button
                  type="submit"
                  disabled={uploadLoading || !pdfFile}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-semibold text-sm transition disabled:opacity-50"
                >
                  {uploadLoading ? "Indexing..." : "Upload and Index"}
                </button>
              </div>
              {uploadMessage && <p className="text-sm text-emerald-400">{uploadMessage}</p>}
            </form>

            {savedPdfs.length > 0 && (
              <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-3">
                <h3 className="text-sm font-semibold text-slate-300">
                  Saved PDFs ({savedPdfs.length})
                </h3>
                <div className="space-y-2">
                  {savedPdfs.map((pdf) => (
                    <div
                      key={pdf.pdf_id}
                      className="flex items-center justify-between gap-4 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedPdfId(pdf.pdf_id)}
                        className={`text-left text-sm truncate transition ${
                          selectedPdfId === pdf.pdf_id
                            ? "text-cyan-300 font-semibold"
                            : "text-slate-200 hover:text-white"
                        }`}
                      >
                        {pdf.filename}{" "}
                        <span className="text-xs text-slate-400 font-normal">
                          ({pdf.page_count} pages, {pdf.chunk_count} chunks)
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePdf(pdf.pdf_id)}
                        className="px-3 py-1 rounded-lg text-xs font-medium text-red-400 hover:bg-red-500/10 shrink-0 transition"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-slate-900/75 backdrop-blur-md border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl">
              <form onSubmit={handleRagSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">
                    Select Saved PDF
                  </label>
                  <select
                    value={selectedPdfId}
                    onChange={(e) => setSelectedPdfId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-purple-400"
                  >
                    <option value="">All Uploaded PDFs ({savedPdfs.length})</option>
                    {savedPdfs.map((pdf) => (
                      <option key={pdf.pdf_id} value={pdf.pdf_id}>
                        {pdf.filename} ({pdf.page_count} pages, {pdf.chunk_count} chunks)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">
                    Ask a Question
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ask anything from your documents..."
                    value={pdfQuestion}
                    onChange={(e) => setPdfQuestion(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-purple-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={pdfLoading}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-semibold text-sm transition disabled:opacity-50"
                >
                  {pdfLoading ? "Searching PDFs..." : "Ask RAG"}
                </button>
              </form>

              {pdfAnswer && (
                <div className="border-t border-slate-800 pt-5 space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-purple-400 mb-2">
                      Answer
                    </h3>
                    <div className="text-sm text-slate-200 leading-7 whitespace-pre-line">
                      {cleanPlainText(pdfAnswer)}
                    </div>
                  </div>

                  {ragSources.length > 0 && (
                    <div className="border-t border-slate-800 pt-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                        Sources
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {ragSources.map((src, idx) => (
                          <span
                            key={`${src.pdf_id}-${src.page}-${idx}`}
                            className="px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-slate-300"
                          >
                            {src.filename} p. {src.page} ({Math.round(src.score * 100)}%)
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "careerpilot" && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {[
                { id: "ask", label: "Supervisor Agent" },
                { id: "profile", label: "Profile" },
                { id: "resume", label: "Resume Analyzer" },
                { id: "skillgap", label: "Skill Gap" },
                { id: "interview", label: "Mock Interview" },
              ].map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => {
                    setCpSubTab(sub.id as typeof cpSubTab);
                    setError("");
                    setCpResult("");
                    setCpAgentName("");
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                    cpSubTab === sub.id
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {cpSubTab === "ask" && (
              <form
                onSubmit={handleCpAsk}
                className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4"
              >
                <h2 className="text-lg font-semibold text-white">CareerPilot AI Supervisor</h2>
                <p className="text-xs text-slate-400">
                  Ask about resumes, mock interviews, skill gaps, job roles, or career roadmaps. The supervisor routes your query to the right specialist agent automatically.
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    required
                    placeholder="e.g., How should I prepare for a Backend Developer interview?"
                    value={cpAskInput}
                    onChange={(e) => setCpAskInput(e.target.value)}
                    className="flex-1 px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="submit"
                    disabled={cpLoading}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white font-semibold text-sm transition disabled:opacity-50"
                  >
                    {cpLoading ? "Routing..." : "Ask Agent"}
                  </button>
                </div>
              </form>
            )}

            {cpSubTab === "profile" && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4"
              >
                <h2 className="text-lg font-semibold text-white">Student Career Profile</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Degree (e.g., B.Tech CSE)"
                    value={cpDegree}
                    onChange={(e) => setCpDegree(e.target.value)}
                    className="px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                  />
                  <input
                    type="number"
                    required
                    placeholder="Graduation Year"
                    value={cpGradYear}
                    onChange={(e) => setCpGradYear(Number(e.target.value))}
                    className="px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <input
                  type="text"
                  required
                  placeholder="Skills (comma-separated, e.g., Python, FastAPI, SQL, Next.js)"
                  value={cpSkills}
                  onChange={(e) => setCpSkills(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                />
                <input
                  type="text"
                  placeholder="Target Role (e.g., Software Engineer / Data Analyst)"
                  value={cpTargetRole}
                  onChange={(e) => setCpTargetRole(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                />
                <textarea
                  rows={2}
                  placeholder="Key Projects (optional)"
                  value={cpProjects}
                  onChange={(e) => setCpProjects(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                />
                <textarea
                  rows={2}
                  placeholder="Interests (optional)"
                  value={cpInterests}
                  onChange={(e) => setCpInterests(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  disabled={cpLoading}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold text-sm transition disabled:opacity-50"
                >
                  {cpLoading ? "Saving..." : "Save Profile"}
                </button>
                {cpProfileMsg && <p className="text-sm text-emerald-400">{cpProfileMsg}</p>}
              </form>
            )}

            {cpSubTab === "resume" && (
              <form
                onSubmit={handleAnalyzeResume}
                className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4"
              >
                <h2 className="text-lg font-semibold text-white">Resume Analysis Agent</h2>
                <input
                  type="file"
                  accept=".pdf"
                  required
                  onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                  className="block w-full text-sm text-slate-300 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-indigo-500/20 file:text-indigo-300"
                />
                <textarea
                  rows={4}
                  placeholder="Paste target job description here (optional for ATS match scoring)"
                  value={resumeJd}
                  onChange={(e) => setResumeJd(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-indigo-400"
                />
                <button
                  type="submit"
                  disabled={cpLoading || !resumeFile}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold text-sm transition disabled:opacity-50"
                >
                  {cpLoading ? "Analyzing..." : "Analyze Resume"}
                </button>
              </form>
            )}

            {cpSubTab === "skillgap" && (
              <form
                onSubmit={handleSkillGap}
                className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4"
              >
                <h2 className="text-lg font-semibold text-white">Skill Gap Agent</h2>
                <input
                  type="text"
                  required
                  placeholder="Target Role (e.g., Full-Stack Developer)"
                  value={gapRole}
                  onChange={(e) => setGapRole(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                />
                <input
                  type="text"
                  placeholder="Current Skills override (optional, uses saved profile if blank)"
                  value={gapSkills}
                  onChange={(e) => setGapSkills(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  disabled={cpLoading}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold text-sm transition disabled:opacity-50"
                >
                  {cpLoading ? "Analyzing..." : "Find Skill Gaps"}
                </button>
              </form>
            )}

            {cpSubTab === "interview" && (
              <div className="space-y-6">
                <form
                  onSubmit={handleStartInterview}
                  className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4"
                >
                  <h2 className="text-lg font-semibold text-white">Mock Interview Agent</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="text"
                      required
                      placeholder="Role (e.g., Backend Engineer)"
                      value={interviewRole}
                      onChange={(e) => setInterviewRole(e.target.value)}
                      className="px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-purple-400"
                    />
                    <select
                      value={interviewType}
                      onChange={(e) => setInterviewType(e.target.value)}
                      className="px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-purple-400"
                    >
                      <option value="Technical">Technical</option>
                      <option value="HR">HR</option>
                      <option value="Behavioral">Behavioral</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={cpLoading}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-semibold text-sm transition disabled:opacity-50"
                  >
                    {cpLoading ? "Generating..." : "Generate 5 Questions"}
                  </button>
                  {interviewQuestions && (
                    <div className="border-t border-slate-800 pt-4 text-sm text-slate-200 leading-7 whitespace-pre-line">
                      {cleanPlainText(interviewQuestions)}
                    </div>
                  )}
                </form>

                <form
                  onSubmit={handleEvaluateAnswer}
                  className="bg-slate-900/75 border border-slate-800 rounded-2xl p-6 space-y-4"
                >
                  <h3 className="text-base font-semibold text-white">Evaluate Your Answer</h3>
                  <input
                    type="text"
                    required
                    placeholder="Paste the interview question"
                    value={evalQuestion}
                    onChange={(e) => setEvalQuestion(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-emerald-400"
                  />
                  <textarea
                    rows={4}
                    required
                    placeholder="Type your answer here..."
                    value={evalAnswer}
                    onChange={(e) => setEvalAnswer(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="submit"
                    disabled={cpLoading}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold text-sm transition disabled:opacity-50"
                  >
                    {cpLoading ? "Evaluating..." : "Evaluate Answer"}
                  </button>
                </form>
              </div>
            )}

            {cpResult && (
              <div className="bg-slate-900/75 border border-cyan-500/30 rounded-2xl p-6 space-y-2 shadow-xl">
                {cpAgentName && (
                  <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    {cpAgentName}
                  </span>
                )}
                <div className="text-sm text-slate-200 leading-7 whitespace-pre-line">
                  {cleanPlainText(cpResult)}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}