import type { PresenceUser } from "../types/project";

interface PresenceBarProps {
  presence: PresenceUser[];
  activeStep: number;
}

export function PresenceBar({ presence, activeStep }: PresenceBarProps) {
  return (
    <section className="presence-panel" aria-label="Session presence">
      <div className="panel-heading">
        <span>Session</span>
        <strong>{presence.filter((user) => user.online).length} online</strong>
      </div>
      <div className="presence-list">
        {presence.map((user) => (
          <div className={`presence-user ${user.online ? "online" : ""}`} key={user.id}>
            <span className="avatar" style={{ backgroundColor: user.color }}>
              {user.name.slice(0, 1)}
            </span>
            <div>
              <strong>{user.name}</strong>
              <span>{user.online ? user.activity : "away"} at step {user.online ? user.cursorStep + 1 : activeStep + 1}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
