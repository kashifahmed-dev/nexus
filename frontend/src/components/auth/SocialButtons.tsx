"use client";
import React from "react";
import {
  IconBrandGithub,
  IconBrandGoogle,
  IconBrandWindows,
} from "@tabler/icons-react";

export const SocialButtons = () => {
  return (
    <>
      <div className="flex items-center gap-3 my-4">
        <div className="h-px flex-1 bg-brand-glow/20" />
        <span className="text-xs text-purple-300/60 uppercase font-medium">
          OR
        </span>
        <div className="h-px flex-1 bg-brand-glow/20" />
      </div>
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled
            title="OAuth coming soon"
            className="flex items-center justify-center gap-2 py-2.5 px-3 bg-brand-base/20 border border-brand-glow/10 rounded-xl text-xs text-brand-glow/55 cursor-not-allowed"
          >
            <IconBrandGoogle size={16} /> Google
          </button>
          <button
            type="button"
            disabled
            title="OAuth coming soon"
            className="flex items-center justify-center gap-2 py-2.5 px-3 bg-brand-base/20 border border-brand-glow/10 rounded-xl text-xs text-brand-glow/55 cursor-not-allowed"
          >
            <IconBrandGithub size={16} /> Github
          </button>
        </div>
        <button
          type="button"
          disabled
          title="OAuth coming soon"
          className="flex items-center justify-center gap-2 py-2.5 px-3 bg-brand-base/20 border border-brand-glow/10 rounded-xl text-xs text-brand-glow/55 cursor-not-allowed"
        >
          <IconBrandWindows size={16} /> Microsoft
        </button>
      </div>
    </>
  );
};
