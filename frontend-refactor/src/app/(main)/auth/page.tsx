"use client";
import { useRouter } from "next/navigation";
import React, { useEffect } from "react";

const AuthPage = () => {
  const router = useRouter();
  useEffect(() => {
    const timer = setTimeout(() => {
      router.push("/auth/login");
    }, 2000);
    return () => clearTimeout(timer);
  }, [router]);
  return (
    <div className="flex justify-center items-center h-dvh">
      <h1 className="text-5xl">Redirecting to the login page...</h1>
    </div>
  );
};

export default AuthPage;
