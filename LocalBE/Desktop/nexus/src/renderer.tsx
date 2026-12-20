import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import './global.css';
import Sidebar, { Tab } from './components/Sidebar';
import StatusBar from './components/StatusBar';
import Paired from './components/Paired';
import DeviceUnpaired from './components/DeviceUnpaired';
import PendingUnpair from './components/PendingUnpair';
import ActivityPanel from './components/ActivityPanel';
import SettingsPanel from './components/SettingsPanel';
import { useNexusStore } from './store/useNexusStore';

const App = () => {
  const [activeTab, setActiveTab] = useState<Tab>('device');
  const isPaired = useNexusStore((state) => state.isPaired);
  const isPendingUnpair = useNexusStore((state) => state.isPendingUnpair);

  const fetchCode = useNexusStore((state) => state.fetchCode);
  const applyStatus = useNexusStore((state) => state.applyStatus);

  useEffect(() => {
    void fetchCode();

    const unsubscribe = window.nexusAPI?.onStatusChange((status) => {
      applyStatus(status);
    });

    return () => {
      unsubscribe?.();
    };
  }, [fetchCode, applyStatus]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-brand-base text-zinc-100">
      {/* ── Left Sidebar ── */}
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* ── Main Content + Atmospheric Ambient Surface ── */}
      <div className="nx-app-backdrop relative flex flex-col flex-1 overflow-hidden bg-brand-base">
        <main className="flex-1 overflow-y-auto px-7 py-6">
          {activeTab === 'device' &&
            (isPendingUnpair ? (
              <PendingUnpair />
            ) : isPaired ? (
              <Paired />
            ) : (
              <DeviceUnpaired />
            ))}
          {activeTab === 'activity' && <ActivityPanel />}
          {activeTab === 'settings' && <SettingsPanel />}
        </main>
        <StatusBar />
      </div>
    </div>
  );
};

const root = document.getElementById('root');
if (root) {
  ReactDOM.createRoot(root).render(<App />);
}
