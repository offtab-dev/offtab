import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page not found' };

const NotFoundPage = () => (
  <div className="py-14">
    <h1 className="text-[clamp(34px,5vw,48px)] leading-tight font-bold tracking-tight">
      Page not found
    </h1>
    <p className="mt-4 text-muted">
      There&apos;s nothing at this address.{' '}
      <Link href="/" className="underline underline-offset-4">
        Go to the home page
      </Link>
    </p>
  </div>
);

export default NotFoundPage;
