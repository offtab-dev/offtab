import type { Metadata } from 'next';
import { AllDownloads } from '../components/all-downloads';
import { DownloadButton } from '../components/download-button';
import { Point, PointText } from '../components/point';
import { Screenshot } from '../components/screenshot';
import corkboard from '../images/corkboard.webp';
import matchday from '../images/matchday.webp';
import mergeReady from '../images/merge-ready-large.webp';
import notifications from '../images/notifications.webp';
import review from '../images/review.webp';
import { getDownloads } from '../lib/get-downloads';
import { EXAMPLES } from '../lib/links';

export const metadata: Metadata = { alternates: { canonical: '/' } };

const Hero = async () => {
  const downloads = await getDownloads();
  return (
    <section id="download" className="pt-10 pb-18 md:pt-18 md:pb-28">
      <h1 className="max-w-[18ch] text-[clamp(40px,7vw,76px)] leading-[1.02] font-bold tracking-tight">
        Your own web apps, in one window
      </h1>
      <p className="mt-6 max-w-[33em] text-lg text-muted md:text-xl">
        Make small apps by hand or with Claude Code. Offtab runs them on your desktop, with backends
        and notifications.
      </p>
      <DownloadButton downloads={downloads} />
      <AllDownloads downloads={downloads} />
    </section>
  );
};

const AnyStyle = () => (
  <Point
    title="Any style you want"
    image={corkboard}
    alt="Corkboard in Offtab, with five paper notes pinned to a cork background"
  >
    <PointText>
      Your apps don&apos;t have to look like Offtab. Use its components and colours, or design your
      own, like Corkboard.
    </PointText>
    <a href={EXAMPLES} className="mt-4 inline-block font-semibold underline underline-offset-4">
      See the example apps
    </a>
  </Point>
);

const Points = () => (
  <div className="mt-18 md:mt-28">
    <Point
      title="Backends that keep running"
      image={matchday}
      alt="Matchday in Offtab, showing Everton 1, Liverpool 1 in a live match"
    >
      <PointText>
        An app can have a backend in Node, Python or any other program. It carries on when you close
        the window.
      </PointText>
    </Point>
    <Point
      title="Notifications"
      image={notifications}
      alt="Offtab's notifications panel, with pull requests ready to merge and goals from a match"
    >
      <PointText>
        Your apps can tell you when something happens. Offtab also keeps their notifications in one
        list.
      </PointText>
    </Point>
    <Point
      title="You choose what runs"
      image={review}
      alt="Offtab asking you to review the permissions Merge Ready wants before it turns on"
    >
      <PointText>
        A new app stays off until you turn it on. Offtab shows you what it asks for first.
      </PointText>
    </Point>
    <AnyStyle />
  </div>
);

const HomePage = () => (
  <>
    <Hero />
    <figure>
      <Screenshot
        image={mergeReady}
        alt="Merge Ready in Offtab, listing five pull requests and which one is ready to merge"
      />
      <figcaption className="mt-3 text-sm text-muted">
        Merge Ready, one of the example apps. It says when your pull requests can be merged.
      </figcaption>
    </figure>
    <Points />
  </>
);

export default HomePage;
