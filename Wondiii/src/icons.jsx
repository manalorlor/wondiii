// Lucide icons (via the react-icons package), plus one kiss face from Font Awesome.
import {
  LuMusic, LuAudioLines, LuVolume2, LuVolumeX, LuChevronLeft, LuChevronRight, LuChevronDown, LuPause, LuPlay,
  LuPartyPopper, LuHeart, LuCake, LuSparkles, LuFlower, LuFlower2, LuGift, LuMailOpen, LuStar, LuSmile,
  LuHeartHandshake, LuGem, LuBicepsFlexed, LuSun, LuWandSparkles, LuFlame, LuRotateCcw, LuClapperboard,
} from 'react-icons/lu';
import { FaFaceKissWinkHeart } from 'react-icons/fa6';

const sized = (C, d = 20) => ({ size = d }) => <C size={size} aria-hidden="true" focusable="false" />;
export const Music = sized(LuMusic), Bell = sized(LuAudioLines), Speaker = sized(LuVolume2), Muted = sized(LuVolumeX);
export const Left = sized(LuChevronLeft), Right = sized(LuChevronRight), Down = sized(LuChevronDown), Pause = sized(LuPause), Play = sized(LuPlay);
export const Star = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c.9 5.800 4.200 9.100 10 10-5.800.9-9.100 4.200-10 10-.9-5.800-4.200-9.100-10-10 5.800-.9 9.100-4.200 10-10z" /></svg>
);

export const ICONS = {
  party: LuPartyPopper, heart: LuHeart, cake: LuCake, sparkles: LuSparkles, flower: LuFlower, tulip: LuFlower2, gift: LuGift,
  mail: LuMailOpen, star: LuStar, smile: LuSmile, kind: LuHeartHandshake, gem: LuGem, strength: LuBicepsFlexed, sun: LuSun,
  wand: LuWandSparkles, flame: LuFlame, replay: LuRotateCcw, film: LuClapperboard, kiss: FaFaceKissWinkHeart,
};
// An icon that sits inline with text.
export const Ico = ({ n, className = '', fill }) => {
  const C = ICONS[n];
  return <C className={`ico ico-${n} ${className}`} {...(fill ? { fill: 'currentColor' } : {})} aria-hidden="true" focusable="false" />;
};
// A gold medallion above each section heading.
export const Heading = ({ icon, children }) => (
  <div className="heading">
    <span className="medallion" aria-hidden="true"><Ico n={icon} /></span>
    <h2 className="script title">{children}</h2>
    <span className="flourish" aria-hidden="true"><i /><Star size={14} /><i /></span>
  </div>
);
