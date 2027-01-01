"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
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

const markdownComponents = {
  h1: ({ node, ...props }: any) => (
    <h1 className="text-lg font-bold text-white mt-3 mb-1.5" {...props} />
  ),
  h2: ({ node, ...props }: any) => (
    <h2 className="text-base font-bold text-white mt-3 mb-1.5" {...props} />
  ),
  h3: ({ node, ...props }: any) => (
    <h3 className="text-sm font-bold text-cyan-300 mt-3 mb-1" {...props} />
  ),
  p: ({ node, ...props }: any) => (
    <p className="mb-2 last:mb-0 text-slate-200 leading-relaxed" {...props} />
  ),
  strong: ({ node, ...props }: any) => (
    <strong className="font-semibold text-white" {...props} />
  ),
  ul: ({ node, ...props }: any) => (
    <ul className="list-disc list-inside space-y-1 mb-2 text-slate-200" {...props} />
  ),
  ol: ({ node, ...props }: any) => (
    <ol className="list-decimal list-inside space-y-1 mb-2 text-slate-200" {...props} />
  ),
  li: ({ node, ...props }: any) => <li className="text-slate-200" {...props} />,
  code: ({ node, ...props }: any) => (
    <code
      className="bg-slate-800 text-cyan-300 px-1.5 py-0.5 rounded text-xs font-mono"
      {...props}
    />
  ),
  hr: ({ node, ...props }: any) => (
    <hr className="border-slate-700 my-3" {...props} />
  ),
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"tasks" | "chat" | "pdf">("tasks");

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

  async function loadChatHistory() {
    try {
      const data = await apiFetch("/ai/history");
      setChats(data);
    } catch {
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
      setUploadMessage(
        `Saved "${data.filename}" (${data.pages} pages, ${data.chunks} chunks)`
      );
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

  function handleLogout() {
    clearToken();
    router.push("/login");
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />

      <div className="flex-1 w-full max-w-7xl mx-auto border-x-2 border-indigo-500/30 bg-slate-950 px-6 sm:px-10 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 pb-6 border-b border-slate-800">
          <div>
            <h1 className="text-3xl font-bold text-white">
              Welcome back{user?.name ? `, ${user.name}` : ""}
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Manage your tasks, chat with Gemini AI, and query PDFs in one place.
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-sm font-medium text-slate-200 transition self-start sm:self-auto"
          >
            Log Out
          </button>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="flex gap-2 border-b border-slate-800 mb-6">
          {[
            { id: "tasks", label: "Tasks" },
            { id: "chat", label: "AI Chat" },
            { id: "pdf", label: "PDF Q&A" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as "tasks" | "chat" | "pdf");
                setError("");
              }}
              className={`px-5 py-2.5 text-sm font-semibold border-b-2 transition ${
                activeTab === tab.id
                  ? "border-cyan-400 text-cyan-300"
                  : "border-transparent text-slate-400 hover:text-slate-200"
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
              className="bg-slate-900 border border-slate-800 border-l-4 border-l-emerald-400 rounded-xl p-5 flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                required
                placeholder="New task title..."
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-emerald-400"
              />
              <input
                type="text"
                placeholder="Short description (optional)"
                value={newTaskDesc}
                onChange={(e) => setNewTaskDesc(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-emerald-400"
              />
              <button
                type="submit"
                disabled={taskLoading}
                className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition disabled:opacity-50"
              >
                {taskLoading ? "Adding..." : "Add Task"}
              </button>
            </form>

            <div className="space-y-3">
              {tasks.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 text-sm">
                  No tasks yet. Add your first task above!
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className="bg-slate-900 border border-slate-800 border-l-4 border-l-emerald-500 rounded-xl p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => handleToggleTask(task)}
                        className="mt-1 h-4 w-4 rounded accent-emerald-500 cursor-pointer"
                      />
                      <div>
                        <p
                          className={`font-medium ${
                            task.completed ? "line-through text-slate-500" : "text-white"
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="text-sm text-slate-400">{task.description}</p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="text-sm text-red-400 hover:text-red-300 font-medium"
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
              className="bg-slate-900 border border-slate-800 border-l-4 border-l-cyan-400 rounded-xl p-5 flex gap-3"
            >
              <input
                type="text"
                required
                placeholder="Ask NexaAI anything..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm transition disabled:opacity-50"
              >
                {chatLoading ? "Thinking..." : "Send"}
              </button>
            </form>

            <div className="space-y-4">
              {chats.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 text-sm">
                  No conversations yet. Ask a question above to start chatting!
                </div>
              ) : (
                chats.map((chat) => (
                  <div
                    key={chat.id}
                    className="bg-slate-900 border border-slate-800 border-l-4 border-l-cyan-500 rounded-xl p-5 space-y-3"
                  >
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        You
                      </span>
                      <p className="text-white mt-1">{chat.message}</p>
                    </div>
                    <div className="border-t border-slate-800 pt-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                        NexaAI
                      </span>
                      <div className="mt-1 text-sm leading-relaxed">
                        <ReactMarkdown components={markdownComponents}>
                          {chat.reply}
                        </ReactMarkdown>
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
              className="bg-slate-900 border border-slate-800 border-l-4 border-l-indigo-400 rounded-xl p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Upload PDF to Library
                  </label>
                  <input
                    type="file"
                    accept=".pdf"
                    required
                    onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-500/20 file:text-indigo-300 hover:file:bg-indigo-500/30"
                  />
                </div>
                <button
                  type="submit"
                  disabled={uploadLoading || !pdfFile}
                  className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition disabled:opacity-50"
                >
                  {uploadLoading ? "Indexing..." : "Upload & Index"}
                </button>
              </div>
              {uploadMessage && (
                <p className="text-sm text-emerald-400">{uploadMessage}</p>
              )}
            </form>

            {savedPdfs.length > 0 && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-300">
                  Saved PDFs ({savedPdfs.length})
                </h3>
                <div className="space-y-2">
                  {savedPdfs.map((pdf) => (
                    <div
                      key={pdf.pdf_id}
                      className="flex items-center justify-between gap-4 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedPdfId(pdf.pdf_id)}
                        className={`text-left text-sm truncate transition ${
                          selectedPdfId === pdf.pdf_id
                            ? "text-purple-300 font-semibold"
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
                        className="text-xs font-medium text-red-400 hover:text-red-300 shrink-0"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-slate-900 border border-slate-800 border-l-4 border-l-purple-400 rounded-xl p-6 space-y-5">
              <form onSubmit={handleRagSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Select Saved PDF
                  </label>
                  <select
                    value={selectedPdfId}
                    onChange={(e) => setSelectedPdfId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-purple-400"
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
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Ask a Question (RAG Search)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Summarize the key points of this document..."
                    value={pdfQuestion}
                    onChange={(e) => setPdfQuestion(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-purple-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={pdfLoading}
                  className="px-5 py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm transition disabled:opacity-50"
                >
                  {pdfLoading ? "Searching PDFs..." : "Ask RAG"}
                </button>
              </form>

              {pdfAnswer && (
                <div className="border-t border-slate-800 pt-4 space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-purple-400 mb-2">Answer</h3>
                    <div className="text-sm leading-relaxed">
                      <ReactMarkdown components={markdownComponents}>
                        {pdfAnswer}
                      </ReactMarkdown>
                    </div>
                  </div>

                  {ragSources.length > 0 && (
                    <div className="border-t border-slate-800 pt-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                        Sources
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {ragSources.map((src, idx) => (
                          <span
                            key={`${src.pdf_id}-${src.page}-${idx}`}
                            className="px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 text-xs text-slate-300"
                          >
                            {src.filename} — p. {src.page} ({Math.round(src.score * 100)}%)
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
      </div>

      <Footer />
    </div>
  );
}