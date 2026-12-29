import { ViewerLibrary } from '@/features/profile/ui/ViewerLibrary';
export const metadata = {
  title: 'Library',
  robots: { index: false, follow: false },
};
export default function LibraryPage() {
  return <ViewerLibrary />;
}
