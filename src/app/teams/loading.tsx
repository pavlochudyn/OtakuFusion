import './teams.scss';
export default function LoadingTeams() {
  return (
    <div className="av-teams" aria-busy="true" role="status">
      <div className="av-directory">
        {Array.from({ length: 8 }, (_, i) => (
          <div
            key={i}
            aria-hidden
            className="way-placeholder"
            style={{
              height: 260,
              background: 'var(--of-surface)',
              borderRadius: 16,
            }}
          />
        ))}
      </div>
    </div>
  );
}
