import './teams.scss';
export default function LoadingTeams() {
  return (
    <div className="av-teams" aria-busy="true" role="status">
      <h1 aria-hidden>
        <i className="way-bone" style={{ width: 190, height: '1lh' }} />
      </h1>
      <div className="team-tools-bone" aria-hidden>
        <i className="way-bone" />
        <i className="way-bone" />
      </div>
      <div className="av-directory">
        {Array.from({ length: 8 }, (_, i) => (
          <section key={i} aria-hidden>
            <div className="way-bone" style={{ height: 46, width: '55%' }} />
            <div className="av-works">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="way-bone"
                  style={{ aspectRatio: '2/3', marginBottom: 69 }}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
