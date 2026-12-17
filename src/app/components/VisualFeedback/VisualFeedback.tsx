interface VisualFeedbackProps {
  color: string;
  visualFeedback: boolean;
  isPlaying: boolean;
}

const VisualFeedback = ({
  color,
  visualFeedback,
  isPlaying,
}: VisualFeedbackProps) => (
  <div className="beat-indicator">
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={isPlaying ? 'Beat indicator, playing' : 'Beat indicator'}
      style={{
        width: 'min(28vw, 100px)',
        height: 'min(28vw, 100px)',
        visibility: visualFeedback ? 'visible' : 'hidden',
      }}
    >
      {/* The colour alternates every beat, so keying on it remounts the
          circle and restarts the pulse animation exactly once per beat.
          The translucent stroke is the soft halo: its inner half sits on the
          fill and disappears, its outer half shows. */}
      <circle
        key={isPlaying ? color : 'rest'}
        className={isPlaying ? 'beat-circle beat-circle--pulse' : 'beat-circle'}
        cx="50"
        cy="50"
        r="38"
        fill={color}
        stroke={color}
        strokeOpacity="0.25"
        strokeWidth="12"
      />
    </svg>
  </div>
);

export default VisualFeedback;
