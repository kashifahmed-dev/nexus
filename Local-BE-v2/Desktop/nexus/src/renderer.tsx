import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import Sidebar, { Tab } from "./components/Sidebar";
import StatusBar from "./components/StatusBar";
import Paired from "./components/Paired";
import DeviceUnpaired from "./components/DeviceUnpaired";
import ActivityPanel from "./components/ActivityPanel";
import SettingsPanel from "./components/SettingsPanel";
import { useNexusStore } from "./store/useNexusStore";

const App = () => {
  const [activeTab, setActiveTab] = useState<Tab>("device");
  const isPaired = useNexusStore((state) => state.isPaired);
  // const isPaired = true;

  const fetchCode = useNexusStore((state) => state.fetchCode);
  const tick = useNexusStore((state) => state.tick);

  useEffect(() => {
    // Initial fetch
    try {
      fetchCode();
    } catch (error) {
      console.error("PIPE IS NOT READY YET CAN'T FETCH CODE");
    }

    // 1-second countdown tick
    const tickInterval = setInterval(tick, 1000);

    // 3-second live cloud sync poll
    const statusInterval = setInterval(fetchCode, 3000);

    return () => {
      clearInterval(tickInterval);
      clearInterval(statusInterval);
    };
  }, []);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-brand-base">
      {/* ── Left Sidebar ── */}
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* ── Main Area with Orbital Purple Ambient Lighting ── */}
      <div className="relative flex flex-col flex-1 overflow-hidden bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-brand/12 via-brand-base to-brand-base">
        {/* Content Panel */}
        <main className="flex-1 overflow-y-auto p-6 flex flex-col justify-center">
          {activeTab === "device" &&
            (isPaired ? <Paired /> : <DeviceUnpaired />)}
          {activeTab === "activity" && <ActivityPanel />}
          {activeTab === "settings" && <SettingsPanel />}
        </main>

        {/* Status Bar */}
        <StatusBar />
      </div>
    </div>
  );
};

const root = document.getElementById("root");
if (root) {
  ReactDOM.createRoot(root).render(<App />);
}
