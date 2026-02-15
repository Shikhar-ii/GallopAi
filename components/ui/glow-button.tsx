"use client";

import * as React from "react";
import { GlowingEffect } from "@/components/ui/glowing-effect";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function GlowButton({ className, ...props }: ButtonProps) {
  return (
    <div className="relative inline-flex rounded-md">
      <GlowingEffect
        spread={32}
        glow={true}
        disabled={false}
        proximity={56}
        inactiveZone={0.02}
        borderWidth={2}
      />
      <Button {...props} className={cn("relative z-10", className)} />
    </div>
  );
}
