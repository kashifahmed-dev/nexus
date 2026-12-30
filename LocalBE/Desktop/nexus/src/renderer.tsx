import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import './global.css';
import Sidebar, { Tab } from './components/Sidebar';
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
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#090909] text-zinc-100">
      {/* ── Minimal Native Top Bar ── */}
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* ── Open Canvas Content ── */}
      <main className="flex-1 overflow-y-auto px-8 py-6 flex flex-col">
        {activeTab === 'device' &&
          (isPendingUnpair ? (
            <PendingUnpair />
          ) : isPaired ? (
            <Paired />
          ) : (
            <DeviceUnpaired />
          ))}
        {activeTab === 'activity' && (
          <div className="w-full max-w-[600px] mx-auto">
            <ActivityPanel />
          </div>
        )}
        {activeTab === 'settings' && (
          <div className="w-full max-w-[600px] mx-auto">
            <SettingsPanel />
          </div>
        )}
      </main>
    </div>
  );
};

const root = document.getElementById('root');
if (root) {
  ReactDOM.createRoot(root).render(<App />);
}
