export function ResumeBone() {
  return (
    <section aria-hidden className="resume-bone">
      <h2>
        <i className="way-bone heading-bone" />
      </h2>
      <div>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <i key={n} className="way-bone" />
        ))}
      </div>
    </section>
  );
}
