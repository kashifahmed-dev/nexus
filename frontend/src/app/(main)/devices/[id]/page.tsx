"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import DeviceSettings from "@/components/DeviceSettings";

function DeviceSettingsContent() {
  const params = useParams<{ id: string }>();
  return <DeviceSettings deviceId={params.id} />;
}

export default function DeviceSettingsPage() {
  return (
    <Suspense fallback={null}>
      <DeviceSettingsContent />
    </Suspense>
  );
}
