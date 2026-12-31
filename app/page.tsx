import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />

      <div className="flex-1 w-full max-w-7xl mx-auto border-x-2 border-indigo-500/30 bg-slate-950 shadow-2xl shadow-indigo-950/40">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 border-b-2 border-indigo-500/30">
          <div className="px-6 sm:px-12 py-20 lg:py-28 max-w-5xl mx-auto text-center">
            <span className="inline-block px-4 py-1.5 mb-6 text-xs font-semibold uppercase tracking-widest text-cyan-300 bg-cyan-500/10 border border-cyan-400/40 rounded-full">
              Intelligent AI Personal Assistant
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-6 leading-tight">
              Your Smart Workspace for{" "}
              <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
                Learning, AI &amp; Tasks
              </span>
            </h1>

            <p className="max-w-2xl mx-auto text-lg text-slate-300 mb-10 leading-relaxed">
              NexaAI brings Gemini-powered chat, instant PDF document Q&amp;A,
              and a secure MongoDB task manager into one fast, unified platform
              built for students and developers.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/dashboard"
                className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold shadow-lg shadow-indigo-600/30 transition w-full sm:w-auto"
              >
                Launch Dashboard
              </Link>
              <Link
                href="/login"
                className="px-8 py-3.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-100 font-semibold border-2 border-slate-600 hover:border-cyan-400 transition w-full sm:w-auto"
              >
                Sign In / Register
              </Link>
            </div>
          </div>
        </section>

        {/* HIGHLIGHTS STRIP */}
        <section className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-indigo-500/30 bg-slate-900/80 border-b-2 border-indigo-500/30 text-center">
          <div className="py-6 px-4">
            <p className="text-2xl font-extrabold text-cyan-400">Gemini AI</p>
            <p className="text-xs uppercase tracking-wider text-slate-400 mt-1">
              Real-time intelligent answers
            </p>
          </div>
          <div className="py-6 px-4">
            <p className="text-2xl font-extrabold text-purple-400">PDF Q&amp;A</p>
            <p className="text-xs uppercase tracking-wider text-slate-400 mt-1">
              Upload &amp; summarize instantly
            </p>
          </div>
          <div className="py-6 px-4">
            <p className="text-2xl font-extrabold text-emerald-400">JWT + MongoDB</p>
            <p className="text-xs uppercase tracking-wider text-slate-400 mt-1">
              Secure, persistent workspace
            </p>
          </div>
        </section>

        {/* CORE FEATURES */}
        <main className="px-6 sm:px-12 py-20 bg-slate-950">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-white mb-3">
              Why Choose NexaAI?
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Everything you need to stay organized and learn faster, cleanly
              separated into focused modules.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-900 border border-slate-800 border-l-4 border-l-cyan-400 rounded-xl p-7 shadow-lg hover:bg-slate-800/80 transition">
              <h3 className="text-xl font-bold text-cyan-300 mb-3">
                AI Chat Assistant
              </h3>
              <p className="text-slate-300 text-sm leading-relaxed mb-5">
                Ask technical questions, brainstorm project ideas, or get study
                explanations powered by Google Gemini. Every chat is saved to
                your personal history.
              </p>
              <Link
                href="/dashboard"
                className="text-cyan-400 font-semibold text-sm hover:underline"
              >
                Open AI Chat →
              </Link>
            </div>

            <div className="bg-slate-900 border border-slate-800 border-l-4 border-l-purple-400 rounded-xl p-7 shadow-lg hover:bg-slate-800/80 transition">
              <h3 className="text-xl font-bold text-purple-300 mb-3">
                Smart PDF Q&amp;A
              </h3>
              <p className="text-slate-300 text-sm leading-relaxed mb-5">
                Upload lecture notes, proposals, or research papers and ask
                anything about them. NexaAI extracts the content and answers in
                seconds.
              </p>
              <Link
                href="/dashboard"
                className="text-purple-400 font-semibold text-sm hover:underline"
              >
                Try PDF Q&amp;A →
              </Link>
            </div>

            <div className="bg-slate-900 border border-slate-800 border-l-4 border-l-emerald-400 rounded-xl p-7 shadow-lg hover:bg-slate-800/80 transition">
              <h3 className="text-xl font-bold text-emerald-300 mb-3">
                Task Manager
              </h3>
              <p className="text-slate-300 text-sm leading-relaxed mb-5">
                Create, track, complete, and delete your daily goals with
                real-time FastAPI and MongoDB persistence secured by JWT login.
              </p>
              <Link
                href="/dashboard"
                className="text-emerald-400 font-semibold text-sm hover:underline"
              >
                Manage Tasks →
              </Link>
            </div>
          </div>
        </main>

        {/* HOW IT WORKS */}
        <section className="px-6 sm:px-12 py-16 bg-gradient-to-r from-slate-900 via-indigo-950/50 to-slate-900 border-y-2 border-indigo-500/30">
          <h2 className="text-3xl font-bold text-center text-white mb-12">
            How It Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-xl bg-slate-950/70 border-l-4 border-l-cyan-500 border border-slate-800">
              <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
                Step 01
              </span>
              <h3 className="font-bold text-lg text-white mt-2 mb-2">
                Create Your Account
              </h3>
              <p className="text-slate-400 text-sm">
                Sign up in seconds with encrypted passwords and JWT-protected
                sessions.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-slate-950/70 border-l-4 border-l-purple-500 border border-slate-800">
              <span className="text-xs font-bold uppercase tracking-widest text-purple-400">
                Step 02
              </span>
              <h3 className="font-bold text-lg text-white mt-2 mb-2">
                Add Tasks or Upload PDFs
              </h3>
              <p className="text-slate-400 text-sm">
                Organize your weekly goals or drop in a PDF document you want to
                explore.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-slate-950/70 border-l-4 border-l-emerald-500 border border-slate-800">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                Step 03
              </span>
              <h3 className="font-bold text-lg text-white mt-2 mb-2">
                Ask NexaAI Anything
              </h3>
              <p className="text-slate-400 text-sm">
                Get structured, instant AI responses and keep all your work in
                one place.
              </p>
            </div>
          </div>
        </section>

        {/* FOUNDER / BUILT BY SECTION */}
        <section className="px-6 sm:px-12 py-20 bg-slate-950">
          <div className="max-w-4xl mx-auto bg-gradient-to-br from-slate-900 to-indigo-950/60 border-2 border-indigo-500/40 border-l-8 border-l-cyan-400 rounded-2xl p-8 sm:p-12 shadow-xl space-y-8">
            {/* Top Profile Header + Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-8">
              <img
                src="/sunil.jpg"
                alt="Sunkara Sunil"
                className="w-32 h-32 sm:w-40 sm:h-40 rounded-full object-cover border-4 border-cyan-400/70 shadow-lg shrink-0"
              />
              <div className="text-center sm:text-left">
                <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
                  Built By
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                  Sunkara Sunil
                </h2>
                <p className="text-slate-300 text-sm sm:text-base mt-1 mb-4">
                  Founder &amp; Full-Stack Developer, NexaAI — Building AI
                  productivity tools for students
                </p>

                {/* Contact Buttons */}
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
        </section>
      </div>

      <Footer />
    </div>
  );
}