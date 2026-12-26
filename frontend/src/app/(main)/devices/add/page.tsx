"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconArrowLeft } from "@tabler/icons-react";
import DeviceSetupForm from "@/components/auth/Devices/DeviceSetupForm";
import FadeIn from "@/components/ui/FadeIn";

export default function AddDevicePage() {
  const router = useRouter();

  return (
    <main className="flex-1 overflow-y-auto bg-brand-base px-5 py-10 text-brand-glow sm:px-8 lg:py-14">
      <FadeIn y={10} className="mx-auto w-full max-w-xl">
        <Link
          href="/devices"
          className="mb-8 inline-flex items-center gap-1.5 text-xs font-medium text-brand-glow/55 transition hover:text-brand-glow"
        >
          <IconArrowLeft size={15} />
          <span>Back to Devices</span>
        </Link>

        <div className="mb-9">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-brand-glow/45 uppercase">
            Devices
          </p>
          <h1 className="mt-2 font-sans text-[clamp(1.75rem,3.5vw,2.25rem)] leading-[1.1] font-bold tracking-[-0.035em] text-brand-glow">
            Add another device
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-brand-glow/60">
            Pair a new Windows PC with your account using the code below.
          </p>
        </div>

        <Suspense>
          <DeviceSetupForm
            variant="add"
            onComplete={() => router.push("/devices")}
          />
        </Suspense>
      </FadeIn>
    </main>
  );
}
