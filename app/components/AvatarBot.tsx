"use client";

import { useEffect, useState } from "react";

type Props = {
  isThinking?: boolean;
  size?: number;
};

export default function AvatarBot({ isThinking = false, size = 56 }: Props) {
  const [blink, setBlink] = useState(false);

  // Random blink every 2–5 seconds
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    function scheduleBlink() {
      const delay = 2000 + Math.random() * 3000;
      timeout = setTimeout(() => {
        setBlink(true);
        setTimeout(() => { setBlink(false); scheduleBlink(); }, 150);
      }, delay);
    }
    scheduleBlink();
    return () => clearTimeout(timeout);
  }, []);

  const eyeHeight = blink ? 1 : 7;

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative flex-shrink-0 ${isThinking ? "animate-thinking" : "animate-float"}`}
    >
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-4px); }
        }
        @keyframes thinking {
          0%, 100% { transform: translateY(0px) scale(1); }
          25%       { transform: translateY(-3px) scale(1.04); }
          75%       { transform: translateY(2px) scale(0.97); }
        }
        @keyframes glow-pulse {
          0%, 100% { opacity: 0.5; r: 20; }
          50%       { opacity: 1;   r: 24; }
        }
        @keyframes antenna-wave {
          0%, 100% { transform: rotate(0deg); }
          30%       { transform: rotate(12deg); }
          60%       { transform: rotate(-8deg); }
        }
        .animate-float    { animation: float 3s ease-in-out infinite; }
        .animate-thinking { animation: thinking 0.6s ease-in-out infinite; }
        .antenna-anim     { transform-origin: 50% 100%;
                            animation: antenna-wave 2s ease-in-out infinite; }
      `}</style>

      <svg
        viewBox="0 0 56 56"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
      >
        {/* Glow behind head */}
        {isThinking && (
          <circle cx="28" cy="30" r="20" fill="#6366f1" opacity="0.15">
            <animate attributeName="r" values="18;24;18" dur="0.9s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.1;0.25;0.1" dur="0.9s" repeatCount="indefinite" />
          </circle>
        )}

        {/* Antenna */}
        <g className="antenna-anim">
          <line x1="28" y1="10" x2="28" y2="4" stroke="#818cf8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="28" cy="3" r="2.5" fill="#6366f1">
            {isThinking && (
              <animate attributeName="fill" values="#6366f1;#a5b4fc;#6366f1" dur="0.6s" repeatCount="indefinite" />
            )}
          </circle>
        </g>

        {/* Head */}
        <rect x="8" y="10" width="40" height="34" rx="12" fill="#1e1b4b" stroke="#6366f1" strokeWidth="1.5" />

        {/* Screen shine */}
        <rect x="10" y="12" width="18" height="6" rx="3" fill="#312e81" opacity="0.6" />

        {/* Left eye */}
        <rect
          x="15"
          y={blink ? "24" : "21"}
          width="8"
          height={eyeHeight}
          rx="3"
          fill={isThinking ? "#a5b4fc" : "#818cf8"}
          style={{ transition: "height 0.08s, y 0.08s" }}
        >
          {isThinking && (
            <animate attributeName="fill" values="#818cf8;#c7d2fe;#818cf8" dur="0.9s" repeatCount="indefinite" />
          )}
        </rect>

        {/* Right eye */}
        <rect
          x="33"
          y={blink ? "24" : "21"}
          width="8"
          height={eyeHeight}
          rx="3"
          fill={isThinking ? "#a5b4fc" : "#818cf8"}
          style={{ transition: "height 0.08s, y 0.08s" }}
        >
          {isThinking && (
            <animate attributeName="fill" values="#818cf8;#c7d2fe;#818cf8" dur="0.9s" repeatCount="indefinite" begin="0.3s" />
          )}
        </rect>

        {/* Mouth */}
        {isThinking ? (
          /* Thinking: wavy mouth */
          <path
            d="M18 34 Q22 31 28 34 Q34 37 38 34"
            stroke="#6366f1"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          >
            <animate
              attributeName="d"
              values="M18 34 Q22 31 28 34 Q34 37 38 34;M18 34 Q22 37 28 34 Q34 31 38 34;M18 34 Q22 31 28 34 Q34 37 38 34"
              dur="0.8s"
              repeatCount="indefinite"
            />
          </path>
        ) : (
          /* Idle: smile */
          <path
            d="M18 33 Q28 39 38 33"
            stroke="#818cf8"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Ear bolts */}
        <circle cx="8" cy="27" r="3" fill="#312e81" stroke="#6366f1" strokeWidth="1" />
        <circle cx="48" cy="27" r="3" fill="#312e81" stroke="#6366f1" strokeWidth="1" />

        {/* Bottom stripe */}
        <rect x="18" y="40" width="20" height="3" rx="1.5" fill="#312e81" opacity="0.8" />
      </svg>
    </div>
  );
}
