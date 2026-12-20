"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useAuthStore } from "@/store/userData.store";

type MarketingCtaProps = {
  className: string;
  signedOutLabel?: string;
  signedInLabel?: string;
  signedInHref?: string;
};

export default function MarketingCta({
  className,
  signedOutLabel = "Create your account",
  signedInLabel = "Open console",
  signedInHref = "/dashboard",
}: MarketingCtaProps) {
  const token = useAuthStore((state) => state.token);
  const isSignedIn = Boolean(token);

  return (
    <Link href={isSignedIn ? signedInHref : "/auth/register"} className={className}>
      {isSignedIn ? signedInLabel : signedOutLabel}
      <ArrowRight size={15} aria-hidden="true" />
    </Link>
  );
}
