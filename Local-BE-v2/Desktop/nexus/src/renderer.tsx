import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import Sidebar, { Tab } from "./components/Sidebar";
import StatusBar from "./components/StatusBar";
import Paired from "./components/Paired";
import DeviceUnpaired from "./components/DeviceUnpaired";
import PendingUnpair from "./components/PendingUnpair";
import ActivityPanel from "./components/ActivityPanel";
import SettingsPanel from "./components/SettingsPanel";
import { useNexusStore } from "./store/useNexusStore";

const App = () => {
  const [activeTab, setActiveTab] = useState<Tab>("device");
  const isPaired = useNexusStore((state) => state.isPaired);
  const isPendingUnpair = useNexusStore((state) => state.isPendingUnpair);

  const fetchCode = useNexusStore((state) => state.fetchCode);

  useEffect(() => {
    void fetchCode();

    const statusInterval = setInterval(() => {
      void fetchCode();
    }, 3000);

    return () => {
      clearInterval(statusInterval);
    };
  }, [fetchCode]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-brand-base text-zinc-100">
      {/* ── Left Sidebar ── */}
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* ── Main Content + Atmospheric Ambient Surface ── */}
      <div
        className="relative flex flex-col flex-1 overflow-hidden bg-brand-base
          bg-[radial-gradient(ellipse_80%_50%_at_20%_-10%,rgba(168,85,247,0.14),transparent),radial-gradient(ellipse_60%_50%_at_90%_100%,rgba(91,33,182,0.10),transparent)]"
      >
        <main className="flex-1 overflow-y-auto px-7 py-6">
          {activeTab === "device" &&
            (isPendingUnpair ? (
              <PendingUnpair />
            ) : isPaired ? (
              <Paired />
            ) : (
              <DeviceUnpaired />
            ))}
          {activeTab === "activity" && <ActivityPanel />}
          {activeTab === "settings" && <SettingsPanel />}
        </main>

        <StatusBar />
      </div>
    </div>
  );
};

const root = document.getElementById("root");
if (root) {
  ReactDOM.createRoot(root).render(<App />);
}
