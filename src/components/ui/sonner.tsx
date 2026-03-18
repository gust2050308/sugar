"use client";

import * as React from "react";
import { Toaster as SonnerToaster } from "sonner";

interface ToasterProps {
  position?: "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";
}

export function Toaster(props: ToasterProps) {
  return (
    <SonnerToaster
      {...props} 
      richColors
      duration={4000}
    />
  );
}
