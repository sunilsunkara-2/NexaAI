import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200">
      <Link href="/" className="text-xl font-bold text-blue-600">
        NexaAI
      </Link>

      <div className="hidden md:flex gap-6 text-gray-700 font-medium">
        <Link href="/" className="hover:text-blue-600">Home</Link>
        <Link href="/dashboard" className="hover:text-blue-600">Dashboard</Link>
        <Link href="/about" className="hover:text-blue-600">About</Link>
        <Link href="/login" className="hover:text-blue-600">Login</Link>
      </div>

      <Link
        href="/login"
        className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold"
        title="Profile"
      >
        U
      </Link>
    </nav>
  );
}