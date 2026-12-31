import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />

      <div className="flex-1 w-full max-w-7xl mx-auto border-x-2 border-indigo-500/30 bg-slate-950">
        {/* HEADER */}
        <section className="px-6 sm:px-12 py-16 bg-gradient-to-r from-indigo-950 via-slate-900 to-purple-950 border-b-2 border-indigo-500/30 text-center">
          <span className="inline-block px-4 py-1 mb-4 text-xs font-bold uppercase tracking-widest text-purple-300 bg-purple-500/10 border border-purple-400/40 rounded-full">
            About NexaAI
          </span>
          <h1 className="text-4xl font-extrabold text-white mb-4">
            Built to Simplify How You Study &amp; Work
          </h1>
          <p className="max-w-2xl mx-auto text-slate-300 leading-relaxed">
            Students and developers constantly switch between to-do apps, PDF
            readers, and AI chatbots. NexaAI combines all three into one secure,
            fast, and distraction-free workspace.
          </p>
        </section>

        {/* ARCHITECTURE & TECH STACK */}
        <main className="px-6 sm:px-12 py-16 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-slate-900 border border-slate-800 border-l-4 border-l-cyan-400 rounded-xl p-7">
              <h2 className="text-xl font-bold text-cyan-300 mb-3">
                Frontend Architecture
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                Built with Next.js (App Router), TypeScript, and Tailwind CSS
                for responsive UI, fast routing, and clean component reuse
                across Home, About, Login, and Dashboard pages.
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 border-l-4 border-l-indigo-400 rounded-xl p-7">
              <h2 className="text-xl font-bold text-indigo-300 mb-3">
                Backend &amp; Security
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                Powered by FastAPI with REST endpoints for authentication, task
                CRUD operations, AI chat history, and PDF text extraction—all
                protected with JWT tokens and hashed passwords.
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 border-l-4 border-l-emerald-400 rounded-xl p-7">
              <h2 className="text-xl font-bold text-emerald-300 mb-3">
                Database Persistence
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                MongoDB stores user accounts, personal tasks, and AI
                conversations securely so your workspace stays synced across
                every login and browser refresh.
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 border-l-4 border-l-purple-400 rounded-xl p-7">
              <h2 className="text-xl font-bold text-purple-300 mb-3">
                AI Intelligence
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                Integrated with Google&apos;s Gemini API (
                <code className="text-purple-200">gemini-3.5-flash-lite</code>)
                to deliver fast, structured answers for general chat and
                document-based Q&amp;A.
              </p>
            </div>
          </div>

          {/* DEVELOPER / FOUNDER PROFILE */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950/60 border-2 border-indigo-500/40 border-l-8 border-l-cyan-400 rounded-2xl p-8 sm:p-12 shadow-xl space-y-8">
            {/* Top Profile Header + Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-8">
              <img
                src="/sunil.jpg"
                alt="Sunkara Sunil"
                className="w-32 h-32 sm:w-40 sm:h-40 rounded-full object-cover border-4 border-cyan-400/70 shadow-lg shrink-0"
              />
              <div className="text-center sm:text-left">
                <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
                  Developer
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                  Sunkara Sunil
                </h2>
                <p className="text-slate-300 text-sm sm:text-base mt-1 mb-4">
                  Founder &amp; Full-Stack Developer, NexaAI — Building AI
                  productivity tools for students
                </p>

                {/* Contact & Dashboard Buttons */}
                <div className="flex flex-wrap justify-center sm:justify-start gap-3">
                  <a
                    href="mailto:sunkarasunil919@gmail.com"
                    className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold transition"
                  >
                    Email Me
                  </a>
                  <a
                    href="https://github.com/sunilsunkara-2/NexaAI"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-semibold border border-slate-600 transition"
                  >
                    GitHub
                  </a>
                  <a
                    href="https://www.linkedin.com/in/YOUR-LINKEDIN-USERNAME"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition"
                  >
                    LinkedIn
                  </a>
                  <Link
                    href="/dashboard"
                    className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-300 text-sm font-semibold border border-cyan-500/40 transition"
                  >
                    Dashboard →
                  </Link>
                </div>
              </div>
            </div>

            {/* Proof & Highlights */}
            <div className="border-t border-slate-800 pt-6">
              <h3 className="text-xs font-bold uppercase tracking-widest text-cyan-400 mb-3">
                Proof &amp; Highlights
              </h3>
              <ul className="space-y-2 text-sm text-slate-300 list-disc list-inside">
                <li>
                  B.Tech student at Anil Neerukonda Institute of Technology and
                  Sciences (ANITS), building full-stack apps with Next.js,
                  FastAPI, and MongoDB.
                </li>
                <li>
                  Cleared Round 1 of Infosys HackWithInfy and advanced to Round
                  2 in Flipkart GRiD 8.0.
                </li>
                <li>
                  Completed a 2-month Data Analytics (Power BI) summer
                  internship with APSSDC.
                </li>
              </ul>
            </div>

            {/* Why I Started This */}
            <div className="border-t border-slate-800 pt-6">
              <h3 className="text-xs font-bold uppercase tracking-widest text-purple-400 mb-3">
                Why I Started This
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                As a B.Tech student, I got tired of juggling five different tabs
                just to study—one app for to-do lists, another for reading
                lecture PDFs, and another for asking AI questions. I built
                NexaAI to bring everything into one fast, secure workspace so
                students and developers can focus on learning and getting work
                done without the clutter.
              </p>
            </div>
          </div>
        </main>
      </div>

      <Footer />
    </div>
  );
}