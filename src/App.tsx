import { useCallback, useMemo, useState } from "react";
import { LandingScreen } from "./components/LandingScreen";
import { PresenceBar } from "./components/PresenceBar";
import { SequencerGrid } from "./components/SequencerGrid";
import { Timeline } from "./components/Timeline";
import { TrackList } from "./components/TrackList";
import { Transport } from "./components/Transport";
import { useAudioEngine } from "./hooks/useAudioEngine";
import { useLocalProject } from "./hooks/useLocalProject";
import { useSyncSocket } from "./hooks/useSyncSocket";
import { createMockPresence } from "./state/project";
import type { ProjectOperation } from "./types/project";

export default function App() {
  const [hasJoinedSession, setHasJoinedSession] = useState(false);
  const { project, dispatch } = useLocalProject();
  const transport = useAudioEngine(project);
  const presence = useMemo(() => createMockPresence(), []);
  const applyRemoteOperation = useCallback((operation: ProjectOperation) => {
    dispatch(operation);
  }, [dispatch]);
  const sync = useSyncSocket(project.id, applyRemoteOperation);
  const dispatchSynced = useCallback((operation: ProjectOperation) => {
    dispatch(operation);
    sync.sendOperation(operation);
  }, [dispatch, sync]);

  if (!hasJoinedSession) {
    return <LandingScreen project={project} onJoin={() => setHasJoinedSession(true)} />;
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <span className="brand-mark">GM</span>
          <div>
            <h1>GroupMix</h1>
            <p>{project.name}</p>
          </div>
        </div>
        <PresenceBar presence={presence} activeStep={transport.activeStep} />
        <TrackList project={project} dispatch={dispatchSynced} />
      </aside>

      <section className="studio">
        <Transport
          tempo={project.tempo}
          isPlaying={transport.isPlaying}
          syncConnected={sync.connected}
          onPlay={transport.play}
          onStop={transport.stop}
          onTempoChange={(tempo) => dispatchSynced({ type: "set-tempo", tempo })}
        />
        <Timeline
          activeStep={transport.activeStep}
          steps={project.stepsPerBar}
          presence={presence}
        />
        <SequencerGrid
          project={project}
          activeStep={transport.activeStep}
          dispatch={dispatchSynced}
          presence={presence}
        />
      </section>
    </main>
  );
}
