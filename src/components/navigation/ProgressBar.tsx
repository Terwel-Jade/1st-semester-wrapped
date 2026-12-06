interface Props {
  count: number;
  index: number;
  labels: string[];
  onSelect: (i: number) => void;
}

/** Story-style segmented progress. Segments are buttons so slides can be jumped to. */
export function ProgressBar({ count, index, labels, onSelect }: Props) {
  return (
    <nav className="progress" data-ui aria-label="Slide progress">
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          className={`progress__seg ${i < index ? "is-done" : ""} ${i === index ? "is-current" : ""}`}
          onClick={() => onSelect(i)}
          aria-label={`Go to slide ${i + 1} of ${count}: ${labels[i] ?? ""}`}
          aria-current={i === index ? "step" : undefined}
        >
          {/* The current segment fills over 4s; keyed so it restarts on every visit. */}
          <span>{i === index && <i key={index} className="progress__fill" />}</span>
        </button>
      ))}
    </nav>
  );
}
