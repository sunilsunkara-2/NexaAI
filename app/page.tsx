import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Card from "@/components/Card";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900">
      <Navbar />
      <Hero />

      <main className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card
          title="AI Assistant"
          description="Ask questions and get quick, helpful answers inside your workspace."
          buttonText="Explore"
        />
        <Card
          title="Smart Dashboard"
          description="Track your weekly progress, tasks, and key stats in one place."
          buttonText="View Dashboard"
        />
        <Card
          title="Team Ready"
          description="Organize your work cleanly and share updates with ease."
          buttonText="Learn More"
        />
      </main>

      <Footer />
    </div>
  );
}