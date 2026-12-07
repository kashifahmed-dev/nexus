"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const AuthPage = () => {
  const router = useRouter();

  useEffect(() => {
    router.replace("/auth/login");
  }, [router]);

  return (
    <div className="flex-1 flex items-center justify-center bg-brand-base">
      <span className="w-6 h-6 border-2 border-brand-hover border-t-transparent rounded-full animate-spin" />
    </div>
  );
};

export default AuthPage;
