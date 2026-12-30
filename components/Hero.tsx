import Link from "next/link";

export default function Hero() {
  return (
    <section className="px-6 py-20 text-center bg-gray-50">
      <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
        Build Smarter with NexaAI
      </h1>
      <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-8">
        Your all-in-one AI-assisted workspace to manage tasks, explore insights, and work faster every day.
      </p>
      <Link
        href="/dashboard"
        className="inline-block px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700"
      >
        Get Started
      </Link>
    </section>
  );
}