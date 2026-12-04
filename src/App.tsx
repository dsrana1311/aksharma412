import { useEffect } from 'react';
import { SiteChrome } from './components/SiteChrome';
import { site } from './content/site';
import { sections } from './content/story';
import { useActiveSection } from './lib/hooks';
import { ChapterFour } from './sections/ChapterFour';
import { ChapterOne } from './sections/ChapterOne';
import { ChapterSix } from './sections/ChapterSix';
import { ChapterThree } from './sections/ChapterThree';
import { ChapterTwo } from './sections/ChapterTwo';
import { Colophon } from './sections/Ending';
import { Exchange } from './sections/Exchange';
import { Letter } from './sections/Letter';
import { Opening } from './sections/Opening';
import { Portrait } from './sections/Portrait';

const ids = sections.map((s) => s.id);

export default function App() {
  const active = useActiveSection(ids);

  // Each part of the story tints the whole page (see styles/tokens.css).
  useEffect(() => {
    const tone = sections.find((s) => s.id === active)?.tone ?? 'paper';
    document.documentElement.dataset.tone = tone;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue(`--tone-${tone}`).trim() || '#F7F1E8');
  }, [active]);

  return (
    <>
      <a className="skip-link" href="#chapter-01">
        Skip to the story
      </a>
      <SiteChrome active={active} />
      <main>
        <Opening />
        <ChapterOne />
        <ChapterTwo />
        <Exchange />
        <ChapterThree />
        <ChapterFour />
        <ChapterSix />
        <Letter />
        {site.drawnInCircles && <Portrait />}
      </main>
      <Colophon />
      <div className="grain" aria-hidden="true" />
    </>
  );
}
