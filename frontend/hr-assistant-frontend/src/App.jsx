import { useState, useRef, useEffect } from "react";
import "./App.css";

import Header from "./components/Header";
import VoiceOrb from "./components/VoiceOrb";
import StatusText from "./components/StatusText";
import BackgroundGlow from "./components/BackgroundGlow";

const API_URL = "/ai/chat";

function newConversationId() {
  return (crypto.randomUUID && crypto.randomUUID()) || String(Date.now());
}

export default function App() {
  const [conversationId, setConversationId] = useState(newConversationId);

  // Voice Assistant State: idle | listening | thinking | speaking | paused
  const [assistantState, setAssistantState] = useState("idle");

  const [messages, setMessages] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState(null);
  const [generatingAudioIndex, setGeneratingAudioIndex] = useState(null);
const [audioUnlocked, setAudioUnlocked] = useState(false);
  const recognitionRef = useRef(null);
  const audioPlayerRef = useRef(null);
  const silenceTimerRef = useRef(null);

  // Refs that mirror state so async callbacks (onended, onresult, timers)
  // always read the LATEST value instead of a stale closure.
  const isSendingRef = useRef(isSending);
  const speakingIndexRef = useRef(speakingIndex);
  const isRecordingRef = useRef(isRecording);

  useEffect(() => {
    isSendingRef.current = isSending;
  }, [isSending]);

  useEffect(() => {
    speakingIndexRef.current = speakingIndex;
  }, [speakingIndex]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
  const unlockAudio = () => {
    setAudioUnlocked(true);
    window.removeEventListener("pointerdown", unlockAudio);
  };

  window.addEventListener("pointerdown", unlockAudio);

  return () =>
    window.removeEventListener("pointerdown", unlockAudio);
}, []);

  // Derive assistantState from what's currently happening
  useEffect(() => {
    if (isRecording) {
      setAssistantState("listening");
    } else if (isSending) {
      setAssistantState("thinking");
    } else if (speakingIndex !== null) {
      setAssistantState("speaking");
    } else {
      setAssistantState("paused");
    }
  }, [isRecording, isSending, speakingIndex]);

  async function sendVoiceMessage(text) {
    if (!text.trim() || isSendingRef.current) return;

    setIsSending(true);
    setError(null);

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, conversationId }),
      });

      if (!res.ok) throw new Error();

      const data = await res.json();
      const newIndex = messages.length;

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.message },
      ]);

      await speakMessage(data.message, newIndex);
    } catch (err) {
      console.error(err);
      setError("Couldn't reach the HR Assistant.");
    } finally {
      setIsSending(false);
    }
  }

  function toggleRecording() {
    // Don't start listening while AI is thinking or speaking
    if (isSendingRef.current || speakingIndexRef.current !== null) return;

    if (isRecordingRef.current) {
      recognitionRef.current?.stop();
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    let finalText = "";

    recognition.onstart = () => {
      setIsRecording(true);
      setError(null);
    };

    recognition.onresult = (event) => {
      clearTimeout(silenceTimerRef.current);

      let transcript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += event.results[i][0].transcript;
        }
      }

      const textToSend = (finalText.trim() || transcript.trim()).trim();

      silenceTimerRef.current = setTimeout(() => {
        if (!textToSend) return;

        if (
          textToSend.toLowerCase() === "stop" ||
          textToSend.toLowerCase() === "stop listening"
        ) {
          recognition.stop();
          return;
        }

        recognition.stop();
        sendVoiceMessage(textToSend);
      }, 700);
    };

    recognition.onerror = (event) => {
      console.log(event.error);
      setIsRecording(false);

      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setError("Microphone access was denied. Please allow mic permissions and reload.");
      }
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (err) {
      // Guards against "InvalidStateError: recognition already started"
      console.error(err);
    }
  }

 async function speakMessage(text, index) {
  if (speakingIndexRef.current === index) {
    audioPlayerRef.current?.pause();
    setSpeakingIndex(null);
    return;
  }

  setGeneratingAudioIndex(index);

  try {
    const res = await fetch("/ai/tts", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json" 
      },
      body: JSON.stringify({ text }),
    });

    if (!res.ok) throw new Error();

    const audioChunks = await res.json();

    audioPlayerRef.current?.pause();

    setSpeakingIndex(index);

    for (const chunk of audioChunks) {
      await playAudioChunk(chunk);
    }

    setSpeakingIndex(null);

    setTimeout(() => {
      if (!isSendingRef.current && !isRecordingRef.current) {
        toggleRecording();
      }
    }, 500);


  } catch (err) {
    console.error(err);
    setSpeakingIndex(null);
    setError("Couldn't play that reply as audio.");
  } finally {
    setGeneratingAudioIndex(null);
  }
}function playAudioChunk(base64Audio) {

  return new Promise((resolve) => {

    const bytes = Uint8Array.from(
      atob(base64Audio),
      c => c.charCodeAt(0)
    );

    const blob = new Blob(
      [bytes],
      {
        type: "audio/mpeg"
      }
    );

    const audioUrl = URL.createObjectURL(blob);

    const audio = new Audio();

    audio.preload = "auto";
    audio.src = audioUrl;

    audioPlayerRef.current = audio;


    audio.onended = () => {
      URL.revokeObjectURL(audioUrl);
      resolve();
    };


    audio.onerror = () => {
      URL.revokeObjectURL(audioUrl);
      resolve();
    };


    audio.play();

  });
}

  return (
    <div className="app">
      <BackgroundGlow />

      <Header />

      <div className="main">
        <div className="assistant">
          <StatusText state={assistantState} />

         <div
  onClick={() => {
    if (!audioUnlocked) {
      setAudioUnlocked(true);
    }
    toggleRecording();
  }}
  style={{
    cursor:
      isSending || speakingIndex !== null ? "default" : "pointer",
  }}
>
  <VoiceOrb state={assistantState} />
</div>

          {error && <div className="error-box">{error}</div>}
        </div>
      </div>
    </div>
  );
}