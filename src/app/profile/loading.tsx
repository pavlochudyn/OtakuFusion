'use client';
import { usePathname } from 'next/navigation';
import { InitialLoader } from '@/components/ui/InitialLoader/InitialLoader';
import { profilePane } from '@/features/profile/ui/profilePane';
export default function Loading() {
  return profilePane(usePathname()) ? null : <InitialLoader />;
}
