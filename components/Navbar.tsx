import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="flex items-center justify-between px-6 py-4 bg-slate-950/90 backdrop-blur border-b border-slate-800 sticky top-0 z-50">
      <Link
        href="/"
        className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent"
      >
        NexaAI
      </Link>

      <div className="hidden md:flex gap-6 text-slate-300 font-medium text-sm">
        <Link href="/" className="hover:text-cyan-400 transition">
          Home
        </Link>
        <Link href="/dashboard" className="hover:text-cyan-400 transition">
          Dashboard
        </Link>
        <Link href="/about" className="hover:text-cyan-400 transition">
          About
        </Link>
        <Link href="/login" className="hover:text-cyan-400 transition">
          Login
        </Link>
      </div>

      <Link
        href="/login"
        className="w-9 h-9 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center font-semibold text-sm transition"
        title="Profile"
      >
        U
      </Link>
    </nav>
  );
}