import type { useTypewriter } from './useTypewriter';

/** A typed line that keeps its full size from the first letter, so nothing jumps. */
export function StoryText({ line, className = 'story-text' }: { line: ReturnType<typeof useTypewriter>; className?: string }) {
  return (
    <p className={className}>
      <span className="sr-only">{line.shown + line.rest}</span>
      <span aria-hidden>
        {line.shown}
        <span className="opacity-0">{line.rest}</span>
      </span>
    </p>
  );
}
