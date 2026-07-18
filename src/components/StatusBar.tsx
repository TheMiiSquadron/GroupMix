interface StatusBarProps {
  collaboratorCount: number;
  cpuLoad: number;
}

export function StatusBar({ collaboratorCount, cpuLoad }: StatusBarProps) {
  return (
    <footer className="status-bar" aria-label="Application status">
      <span>Ready</span>
      <span>Saved</span>
      <span>Connected</span>
      <span>{collaboratorCount} Collaborators</span>
      <span>CPU {cpuLoad}%</span>
      <span>Sample Rate ---- Hz</span>
      <span>Buffer ----</span>
    </footer>
  );
}
