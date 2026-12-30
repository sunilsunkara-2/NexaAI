import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function DashboardPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900">
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-20 flex-1">
        <h1 className="text-3xl font-bold mb-4">Dashboard</h1>
        <p className="text-gray-600">
          Welcome to your NexaAI Dashboard. Here you will see your weekly tasks,
          saved projects, and AI activity once backend features are connected.
        </p>
      </main>
      <Footer />
    </div>
  );
}