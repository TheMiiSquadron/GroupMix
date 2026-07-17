import type { ProjectState } from "../types/project";

interface LandingScreenProps {
  project: ProjectState;
  onJoin: () => void;
}

export function LandingScreen({ project, onJoin }: LandingScreenProps) {
  return (
    <main className="landing">
      <section className="landing-panel">
        <div className="brand-block large">
          <span className="brand-mark">GM</span>
          <div>
            <h1>GroupMix</h1>
            <p>Collaborative music sketches, built from the first beat for shared sessions.</p>
          </div>
        </div>

        <div className="session-card">
          <span className="eyebrow">Local prototype session</span>
          <h2>{project.name}</h2>
          <div className="session-stats">
            <span>{project.tracks.length} tracks</span>
            <span>{project.tempo} BPM</span>
            <span>autosaved locally</span>
          </div>
          <button className="primary-button" type="button" onClick={onJoin}>
            Open Session
          </button>
        </div>
      </section>
    </main>
  );
}
