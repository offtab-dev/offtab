import { useClicks } from 'old-clicks';
import 'old-clicks/style.css';
import dot from './dot.svg';
import './index.css';
import { TITLE } from './title.ts';

const HomePage = () => (
  <div className="workshop p-[13px] before:content-['x']">
    <h1>{TITLE}</h1>
    <img src={dot} alt="" />
    <p>Clicks: {useClicks()}</p>
  </div>
);

export default HomePage;
