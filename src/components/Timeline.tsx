import type { PresenceUser } from "../types/project";

interface TimelineProps {
  activeStep: number;
  steps: number;
  presence: PresenceUser[];
}

export function Timeline({ activeStep, steps, presence }: TimelineProps) {
  return (
    <section className="timeline" aria-label="Arrangement timeline">
      {Array.from({ length: steps }, (_, index) => (
        <div className={index === activeStep ? "timeline-step active" : "timeline-step"} key={index}>
          <span>{index + 1}</span>
          {presence
            .filter((user) => user.online && user.cursorStep === index)
            .map((user) => (
              <span
                className="presence-cursor"
                style={{ backgroundColor: user.color }}
                title={`${user.name} cursor`}
                key={user.id}
              />
            ))}
        </div>
      ))}
    </section>
  );
}
