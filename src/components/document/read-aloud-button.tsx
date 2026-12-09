"use client";

import { Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { interfaceCopy } from "@/lib/i18n/copy";
import { pickVoice } from "@/lib/speech/pick-voice";

type ReadAloudButtonProps = {
  text: string;
  languageTag: string;
};

const subscribeNever = () => () => {};

/** A voice for the language, or null when this device has none. */
function findVoice(languageTag: string): SpeechSynthesisVoice | null | undefined {
  const voices = window.speechSynthesis.getVoices();
  // Some browsers load voices late; undefined means "not known yet".
  if (voices.length === 0) return undefined;
  return pickVoice(voices, languageTag);
}

export function ReadAloudButton({ text, languageTag }: ReadAloudButtonProps) {
  const [speaking, setSpeaking] = useState(false);
  const { t } = interfaceCopy(languageTag);
  const [message, setMessage] = useState<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const supported = useSyncExternalStore(
    subscribeNever,
    () => "speechSynthesis" in window,
    () => false,
  );

  useEffect(() => {
    return () => {
      // Stop only this button's speech, not another button's.
      if (utteranceRef.current && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  if (!supported) return null;

  function toggle() {
    window.speechSynthesis.cancel();
    setMessage(null);
    if (speaking) {
      utteranceRef.current = null;
      setSpeaking(false);
      return;
    }

    const voice = findVoice(languageTag);
    if (voice === null) {
      setMessage(t.noVoice);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = languageTag;
    if (voice) utterance.voice = voice;
    utterance.rate = 0.9;
    const finish = () => {
      if (utteranceRef.current === utterance) utteranceRef.current = null;
      setSpeaking(false);
    };
    utterance.onend = finish;
    utterance.onerror = finish;
    utteranceRef.current = utterance;
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        className="inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent"
      >
        {speaking ? <Square className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
        {speaking ? t.stop : t.read}
      </button>
      {message && (
        <p role="status" className="w-full text-sm font-medium">
          {message}
        </p>
      )}
    </>
  );
}
