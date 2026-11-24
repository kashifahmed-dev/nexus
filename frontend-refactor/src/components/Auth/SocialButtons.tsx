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
        <div className="h-px flex-1 bg-white/20" />
        <span className="text-xs text-purple-300/60 uppercase font-medium">
          OR
        </span>
        <div className="h-px flex-1 bg-white/20" />
      </div>
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="flex items-center justify-center gap-2 py-2 px-3 bg-black/20 hover:bg-white/10 border border-white/10 rounded-lg text-xs text-white transition cursor-pointer"
          >
            <IconBrandGoogle size={16} /> Google
          </button>
          <button
            type="button"
            className="flex items-center justify-center gap-2 py-2 px-3 bg-black/20 hover:bg-white/10 border border-white/10 rounded-lg text-xs text-white transition cursor-pointer"
          >
            <IconBrandGithub size={16} /> Github
          </button>
        </div>
        <button
          type="button"
          className="flex items-center justify-center gap-2 py-2 px-3 bg-black/20 hover:bg-white/10 border border-white/10 rounded-lg text-xs text-white transition cursor-pointer"
        >
          <IconBrandWindows size={16} /> Microsoft
        </button>
      </div>
    </>
  );
};
