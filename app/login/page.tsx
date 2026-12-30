import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900">
      <Navbar />
      <main className="max-w-md mx-auto px-6 py-20 flex-1">
        <h1 className="text-3xl font-bold mb-4">Login</h1>
        <p className="text-gray-600">
          Sign-in and account creation will be added here in the upcoming weeks.
        </p>
      </main>
      <Footer />
    </div>
  );
}