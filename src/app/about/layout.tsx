// The page itself runs in the browser, so its metadata lives here.
export const metadata = {
  title: 'About',
  description: 'What Aniway is, how it is built and who makes it.',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
