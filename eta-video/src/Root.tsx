import {Composition} from 'remotion';
import {Main} from './Main';
import timeline from './data/timeline.json';
import {HEIGHT, WIDTH} from './theme';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="ETA"
    component={Main}
    durationInFrames={timeline.durationInFrames}
    fps={timeline.fps}
    width={WIDTH}
    height={HEIGHT}
  />
);
