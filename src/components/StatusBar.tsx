interface StatusBarProps {
  collaboratorCount: number;
}

export function StatusBar({ collaboratorCount }: StatusBarProps) {
  return (
    <footer className="status-bar" aria-label="Application status">
      <span>Ready</span>
      <span>Saved</span>
      <span>Connected</span>
      <span>{collaboratorCount} Collaborators</span>
      <span>CPU --%</span>
      <span>Sample Rate ---- Hz</span>
      <span>Buffer ----</span>
    </footer>
  );
}
