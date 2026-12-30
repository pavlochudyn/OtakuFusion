import { pageMetadata } from '@/config/page-meta';
import { Suspense } from 'react';
import {
  LibraryPanel,
  ViewerLibrary,
} from '@/features/profile/ui/ViewerLibrary';
export const metadata = {
  ...pageMetadata('library'),
  robots: { index: false, follow: false },
};
export default function LibraryPage() {
  // The tab is only known in the browser. Prerender the same panel so nothing jumps.
  return (
    <Suspense
      fallback={<LibraryPanel embedded={false} path="/library" tab={null} />}
    >
      <ViewerLibrary />
    </Suspense>
  );
}
