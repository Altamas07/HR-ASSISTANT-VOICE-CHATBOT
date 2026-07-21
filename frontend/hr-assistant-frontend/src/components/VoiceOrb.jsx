import { Mic, Brain, Volume2, Pause } from "lucide-react";

export default function VoiceOrb({ state, onClick }) {
  const getIcon = () => {
    switch (state) {
      case "listening":
        return <Mic size={60} />;

      case "thinking":
        return <Brain size={60} />;

      case "speaking":
        return <Volume2 size={60} />;

      case "paused":
        return <Pause size={60} />;

      default:
        return <Mic size={60} />;
    }
  };

  return (
    <div
      className={`voice-orb ${state}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          onClick?.();
        }
      }}
    >
      <div className="ring ring1"></div>
      <div className="ring ring2"></div>
      <div className="ring ring3"></div>

      <div className="orb-core">
        {getIcon()}
      </div>
    </div>
  );
}