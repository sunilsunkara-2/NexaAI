import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900">
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-20 flex-1">
        <h1 className="text-3xl font-bold mb-4">About NexaAI</h1>
        <p className="text-gray-600">
          NexaAI is an AI-assisted workspace built as part of the 10-week Full Stack
          Web Development program. It helps students and teams stay organized and productive.
        </p>
      </main>
      <Footer />
    </div>
  );
}