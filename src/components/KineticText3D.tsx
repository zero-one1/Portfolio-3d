import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface KineticText3DProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  accentWord?: string;
  accentColor?: string;
  delay?: number;
}

export const KineticText3D: React.FC<KineticText3DProps> = ({
  text,
  as = 'h1',
  className = '',
  accentWord,
  accentColor,
  delay = 0,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const words = text.split(' ');

  const Tag = as;

  if (shouldReduceMotion) {
    return (
      <Tag className={className} style={{ textWrap: 'balance' }}>
        {words.map((word, idx) => {
          const isAccent =
            accentWord && word.toLowerCase().replace(/[^a-z0-9]/g, '') === accentWord.toLowerCase();
          return (
            <span
              key={`${word}-${idx}`}
              style={isAccent && accentColor ? { color: accentColor } : undefined}
            >
              {word}
              {idx < words.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </Tag>
    );
  }

  return (
    <Tag
      className={`perspective-1000 ${className}`}
      style={{ textWrap: 'balance' }}
      aria-label={text}
    >
      {words.map((word, idx) => {
        const isAccent =
          accentWord && word.toLowerCase().replace(/[^a-z0-9]/g, '') === accentWord.toLowerCase();
        return (
          <span
            key={`${word}-${idx}`}
            className="inline-block overflow-hidden align-bottom mr-[0.26em] last:mr-0"
            aria-hidden="true"
          >
            <motion.span
              className="inline-block preserve-3d origin-bottom"
              initial={{
                opacity: 0,
                rotateX: 72,
                rotateY: -12,
                y: 28,
                z: -45,
              }}
              animate={{
                opacity: 1,
                rotateX: 0,
                rotateY: 0,
                y: 0,
                z: 0,
              }}
              transition={{
                duration: 0.65,
                delay: delay + idx * 0.045,
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={{
                rotateX: -8,
                rotateY: 6,
                y: -2,
                transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] },
              }}
              style={isAccent && accentColor ? { color: accentColor } : undefined}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </Tag>
  );
};
