import { WayLogo } from '@/components/WayLogo';
import './auth.scss';
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="av-auth">
      <section>
        <h1>
          <WayLogo />
        </h1>
        {children}
      </section>
    </div>
  );
}
