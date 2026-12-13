import { Suspense } from "react";
import NavBar from "@/components/NavBar";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
      <Suspense fallback={null}>
        <NavBar />
      </Suspense>
      {children}
    </div>
  );
}
