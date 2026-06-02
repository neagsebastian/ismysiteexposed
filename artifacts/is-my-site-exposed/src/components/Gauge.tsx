import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface GaugeProps {
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
}

export function Gauge({ score, grade }: GaugeProps) {
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = score;
    if (start === end) {
      setAnimatedScore(end);
      return;
    }

    const duration = 1500; // ms
    const incrementTime = 20;
    const steps = duration / incrementTime;
    const increment = end / steps;

    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setAnimatedScore(end);
        clearInterval(timer);
      } else {
        setAnimatedScore(Math.floor(start));
      }
    }, incrementTime);

    return () => clearInterval(timer);
  }, [score]);

  // Determine color based on score
  let colorClass = "text-primary"; // fallback
  let strokeColor = "hsl(180 100% 45%)"; // default primary neon cyan
  
  if (score >= 70) {
    colorClass = "text-green-500";
    strokeColor = "hsl(140 100% 50%)"; // neon green
  } else if (score >= 40) {
    colorClass = "text-yellow-500";
    strokeColor = "hsl(45 100% 50%)"; // neon yellow
  } else {
    colorClass = "text-red-500";
    strokeColor = "hsl(0 100% 60%)"; // neon red
  }

  const radius = 120;
  const strokeWidth = 16;
  const normalizedRadius = radius - strokeWidth * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center py-8" data-testid="score-gauge">
      <svg
        height={radius * 2}
        width={radius * 2}
        className="transform -rotate-90 drop-shadow-[0_0_15px_rgba(0,0,0,0.5)]"
      >
        {/* Background track */}
        <circle
          stroke="hsl(0 0% 15%)"
          fill="transparent"
          strokeWidth={strokeWidth}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        {/* Animated value track */}
        <motion.circle
          stroke={strokeColor}
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          r={normalizedRadius}
          cx={radius}
          cy={radius}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          style={{
            strokeDasharray: circumference,
            filter: `drop-shadow(0 0 10px ${strokeColor})`,
          }}
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center text-center">
        <span className={`text-6xl font-display font-bold ${colorClass}`} data-testid={`grade-${grade}`}>
          {grade}
        </span>
        <span className="text-xl font-mono text-muted-foreground mt-2" data-testid="score-value">
          {animatedScore} <span className="text-sm opacity-50">/ 100</span>
        </span>
      </div>
    </div>
  );
}
