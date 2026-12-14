"use client";

import { useEffect } from "react";
import { usePreferences } from "@/lib/preferences/device";

/** Applies display settings (larger text) to the whole page. */
export function DisplayPreferences() {
  const { largeText } = usePreferences();
  useEffect(() => {
    if (largeText) document.documentElement.dataset.text = "large";
    else delete document.documentElement.dataset.text;
  }, [largeText]);
  return null;
}
