"use client";
import { useState } from "react";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";
import { VerifyOtpForm } from "./VerifyOtpForm";
import { ResetPasswordForm } from "./ResetPasswordForm";

// Line 10:
type CardProps = {
  cardType: "Login" | "Register" | "ResetPassword";
  onToggle?: () => void;
};

const Card = ({ cardType, onToggle }: CardProps) => {
  const [internalMode, setInternalMode] = useState<
    "Login" | "Register" | "ResetPassword" | "DeviceSetup" | null
  >(null);
  const [step, setStep] = useState<"form" | "otp">("form");
  const [registerData, setRegisterData] = useState({
    name: "",
    email: "",
    password: "",
    retrySeconds: 60,
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const activeMode = internalMode ?? cardType;

  const getTitle = () => {
    if (step === "otp") return "Verify OTP";
    if (activeMode === "ResetPassword") return "Reset Password";
    if (activeMode === "DeviceSetup") return "Device Setup";
    return activeMode;
  };

  return (
    <div className="w-full max-w-105 bg-linear-to-b from-brand-base to-brand-border border-2 border-purple-400/50 rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-2xl shadow-purple-950/60">
      {/* Title */}
      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white text-center mb-4 sm:mb-6 tracking-wide font-shoulders">
        {getTitle()}
      </h1>

      {/* Alerts */}
      {errorMsg && (
        <div className="mb-4 p-2.5 bg-red-500/20 border border-red-500/40 rounded-xl text-xs text-red-200 text-center animate-fade-in">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="mb-4 p-2.5 bg-green-500/20 border border-green-500/40 rounded-xl text-xs text-green-200 text-center animate-fade-in">
          {successMsg}
        </div>
      )}

      {/* Form Views */}
      {activeMode === "Login" && (
        <LoginForm
          onToggle={onToggle}
          onForgotPassword={() => {
            setErrorMsg(null);
            setSuccessMsg(null);
            setInternalMode("ResetPassword");
          }}
          onError={setErrorMsg}
          onSuccess={setSuccessMsg}
        />
      )}

      {activeMode === "Register" &&
        (step === "form" ? (
          <RegisterForm
            onToggle={onToggle}
            onOtpSent={(data) => {
              setRegisterData(data);
              setStep("otp");
              setErrorMsg(null);
            }}
            onError={setErrorMsg}
            onSuccess={setSuccessMsg}
          />
        ) : (
          <VerifyOtpForm
            userData={registerData}
            initialSeconds={registerData.retrySeconds || 60}
            onBack={() => setStep("form")}
            onError={setErrorMsg}
            onSuccess={setSuccessMsg}
          />
        ))}

      {activeMode === "ResetPassword" && (
        <ResetPasswordForm
          onBackToLogin={() => {
            setErrorMsg(null);
            setSuccessMsg(null);
            if (internalMode) {
              setInternalMode(null);
            } else if (onToggle) {
              onToggle();
            }
          }}
          onError={setErrorMsg}
          onSuccess={setSuccessMsg}
        />
      )}
    </div>
  );
};

export default Card;
