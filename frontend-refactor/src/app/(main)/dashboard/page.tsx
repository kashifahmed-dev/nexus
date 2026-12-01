import Sidebar from "@/components/ui/Sidebar";

export default function DashboardPage() {
  return (
    <main className="flex min-h-0 flex-1 gap-6 p-6">
      <Sidebar />
      <section className="flex-1 rounded-3xl bg-brand-surface p-8">
        Dashboard content
      </section>
    </main>
  );
}
