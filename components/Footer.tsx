import Link from "next/link";

export default function Footer() {
  return (
    <footer className="px-6 py-8 bg-gray-900 text-gray-300 mt-auto">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-sm">© 2026 NexaAI. All rights reserved.</p>
        <div className="flex gap-6 text-sm">
          <Link href="/" className="hover:text-white">Home</Link>
          <Link href="/dashboard" className="hover:text-white">Dashboard</Link>
          <Link href="/about" className="hover:text-white">About</Link>
          <Link href="/login" className="hover:text-white">Login</Link>
        </div>
      </div>
    </footer>
  );
}