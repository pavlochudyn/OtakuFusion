import { ResumeBone } from '@/features/watch/ui/ContinueWatchingSection/ResumeBone';
import './Home.scss';
export function HeroBone() {
  return (
    <div className="av-feature" aria-busy="true">
      <div className="av-stage hero-bone">
        <i className="way-bone" />
        <i className="way-bone" />
        <i className="way-bone" />
      </div>
    </div>
  );
}
export function TalkBones() {
  return (
    <div className="talk-bones" aria-hidden>
      {[1, 2, 3].map((i) => (
        <i key={i} className="way-bone" />
      ))}
    </div>
  );
}
export function PanelBone({ talk = false }: { talk?: boolean }) {
  return (
    <section aria-busy="true">
      <header>
        <i className="way-bone heading-bone" />
      </header>
      {talk ? <TalkBones /> : <div className="way-bone av-random" />}
    </section>
  );
}
export function Reserve({ wide = false }: { wide?: boolean }) {
  return (
    <div aria-hidden className={wide ? 'av-shelf wide' : 'av-shelf'}>
      <header>
        <i className="way-bone heading-bone" />
      </header>
      <div className="av-strip">
        {Array.from({ length: wide ? 4 : 8 }, (_, i) => (
          <div className="av-reserve way-bone" key={i} />
        ))}
      </div>
    </div>
  );
}

export default function HomeSkeleton() {
  return (
    <div
      className="av-home"
      aria-busy="true"
      role="status"
      aria-label="Loading"
    >
      <HeroBone />
      <div className="av-feed">
        <Reserve wide />
        <ResumeBone />
        <div className="av-duo">
          <PanelBone />
          <PanelBone talk />
        </div>
        <div className="av-calendar way-bone" />
        <Reserve />
        <Reserve />
        <Reserve />
        <section className="av-stacks">
          <h2>
            <i className="way-bone heading-bone" />
          </h2>
          <div>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="stack-bone">
                <span className="way-bone" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
