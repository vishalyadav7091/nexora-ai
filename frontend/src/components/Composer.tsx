import { useEffect, useRef, useState } from "react";
import { ArrowUp, Mic, MicOff, Square, Sparkles, Volume2, VolumeX } from "lucide-react";
import { transcribeVoice } from "../lib/api";

interface Props { streaming: boolean; onSend: (text: string) => void; onStop: () => void; voiceReplies: boolean; onVoiceRepliesChange: (enabled: boolean) => void; }

export default function Composer({ streaming, onSend, onStop, voiceReplies, onVoiceRepliesChange }: Props) {
  const [value, setValue] = useState("");
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const media = useRef<MediaStream | null>(null);
  const audioParts = useRef<Blob[]>([]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [value]);
  useEffect(() => () => {
    recorder.current?.stop();
    media.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const submit = () => {
    const text = value.trim();
    if (!text || streaming || transcribing) return;
    onSend(text);
    setValue("");
  };

  const toggleRecording = async () => {
    setVoiceError("");
    if (recording) {
      recorder.current?.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setVoiceError("Microphone recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const activeRecorder = new MediaRecorder(stream);
      media.current = stream;
      recorder.current = activeRecorder;
      audioParts.current = [];
      activeRecorder.ondataavailable = (event) => {
        if (event.data.size) audioParts.current.push(event.data);
      };
      activeRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        media.current = null;
        const audio = new Blob(audioParts.current, { type: activeRecorder.mimeType || "audio/webm" });
        if (!audio.size) return;
        setTranscribing(true);
        try {
          const transcript = await transcribeVoice(audio);
          if (transcript) setValue((current) => current.trim() ? `${current.trim()} ${transcript}` : transcript);
          else setVoiceError("I couldn't hear clear speech. Try again.");
          ref.current?.focus();
        } catch (error) {
          setVoiceError((error as Error).message || "Voice transcription failed.");
        } finally {
          setTranscribing(false);
        }
      };
      activeRecorder.start();
      setRecording(true);
    } catch (error) {
      const err = error as DOMException;
      setVoiceError(err.name === "NotAllowedError" ? "Allow microphone access in your browser to use voice input." : "Could not start the microphone.");
    }
  };

  return <div className="px-4 pb-5 pt-3 sm:px-6">
    <div className="mx-auto max-w-3xl">
      <div className="rounded-[20px] border border-white/[0.09] bg-[#111722]/95 p-2 shadow-[0_18px_60px_rgba(0,0,0,.22)] transition focus-within:border-cyan-200/25 focus-within:shadow-[0_0_0_3px_rgba(103,232,249,.035)]">
        <div className="flex items-end gap-2">
          <button
            onClick={toggleRecording}
            disabled={streaming || transcribing}
            aria-label={recording ? "Stop voice recording" : "Record a voice message"}
            title={recording ? "Stop recording" : "Speak to Nexora"}
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition disabled:opacity-40 ${recording ? "animate-pulse bg-rose-400/15 text-rose-300" : "text-slate-400 hover:bg-white/[0.06] hover:text-cyan-200"}`}
          >
            {recording ? <MicOff size={17} /> : <Mic size={17} />}
          </button>
          <textarea ref={ref} value={value} rows={1} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} placeholder={recording ? "Listening… press the mic to finish" : transcribing ? "Transcribing your voice…" : "Message Nexora…"} aria-label="Message" className="max-h-[200px] min-h-11 flex-1 resize-none bg-transparent px-2 py-2.5 text-sm leading-6 text-slate-100 placeholder:text-slate-600 focus:outline-none" />
          {streaming ? <button onClick={onStop} aria-label="Stop generating" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.06] text-slate-200 hover:bg-white/10"><Square size={13} fill="currentColor" /></button> : <button onClick={submit} disabled={!value.trim() || transcribing} aria-label="Send message" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-cyan-200 to-sky-400 text-slate-950 shadow-[0_5px_18px_rgba(34,211,238,.15)] transition hover:brightness-110 disabled:opacity-25"><ArrowUp size={19} strokeWidth={2.5} /></button>}
        </div>
        <div className="mt-1 flex items-center justify-between gap-3 px-3 pb-1">
          <span className="flex items-center gap-1.5 text-[10px] text-slate-600"><Sparkles size={11} className="text-cyan-200/60" /> Nexora can make mistakes—check important details.</span>
          <div className="flex items-center gap-3">
            <button onClick={() => onVoiceRepliesChange(!voiceReplies)} aria-pressed={voiceReplies} className={`flex items-center gap-1 text-[10px] transition ${voiceReplies ? "text-cyan-200" : "text-slate-600 hover:text-slate-400"}`} title="Read assistant replies aloud">
              {voiceReplies ? <Volume2 size={12} /> : <VolumeX size={12} />}{voiceReplies ? "Voice replies on" : "Voice replies off"}
            </button>
            <span className="hidden text-[10px] text-slate-600 sm:block">Enter to send · /calc · /time</span>
          </div>
        </div>
      </div>
      {voiceError && <p role="status" className="mx-3 mt-2 text-xs text-rose-300">{voiceError}</p>}
      {(recording || transcribing) && <p aria-live="polite" className="mx-3 mt-2 flex items-center gap-2 text-xs text-cyan-200/80"><span className={`h-1.5 w-1.5 rounded-full ${recording ? "animate-pulse bg-rose-300" : "animate-pulse bg-cyan-300"}`} />{recording ? "Listening · your audio is sent to Groq for transcription when you stop" : "Transcribing with Groq Whisper…"}</p>}
    </div>
  </div>;
}
