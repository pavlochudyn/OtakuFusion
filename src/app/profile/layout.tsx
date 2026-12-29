'use client';

import { ProfileSlot } from '@/features/profile/ui/ProfileCache';
import { ProfileSkeleton } from '@/features/profile/ui/ProfileSkeleton';
import { profilePane } from '@/features/profile/ui/profilePane';
import { useParams, usePathname, useSearchParams } from 'next/navigation';
import { ProfileHero, ProfileLayoutNav } from '@/features/profile';
import { useAuth } from '@/context/AuthContext';
import '@/features/profile/profile.scss';

type LayoutProfileType = {
  children: React.ReactNode;
};

export default function LayoutProfile({ children }: LayoutProfileType) {
  const pane = profilePane(usePathname(), useSearchParams().get('tab'));
  const { username } = useParams();
  const { user, isLoading } = useAuth();

  return (
    <div className="profile-shell mx-auto mt-[80px] w-full px-4 py-8 sm:px-6 lg:px-10">
      {isLoading && pane && (
        <div className="profile-bones bones-identity" aria-hidden>
          <i />
          <i />
          <i />
        </div>
      )}
      {user && !username ? (
        <>
          <ProfileHero
            username={user.username}
            avatar={user.avatar}
            isVerified={user.isVerified}
          />
          <ProfileLayoutNav />
        </>
      ) : null}
      {pane && (
        <ProfileSlot pane={pane} fallback={<ProfileSkeleton pane={pane} />} />
      )}
      {children}
    </div>
  );
}
