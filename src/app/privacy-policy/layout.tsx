import { pageMetadata } from '@/config/page-meta';
// The page itself runs in the browser, so its metadata lives here.
export const metadata = pageMetadata('privacy');
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
