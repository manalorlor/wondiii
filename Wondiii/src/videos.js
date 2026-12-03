// Her videos. Files live in the media folder next to index.html.
// frame: arch | polaroid | heart | film
import v1 from './photos/v1.jpg';
import v2 from './photos/v2.jpg';
import v3 from './photos/v3.jpg';
import v4 from './photos/v4.jpg';

export const VIDEOS = [
  { src: 'media/v1.mp4', poster: v1, frame: 'arch', label: 'Video 1', focus: '50% 18%' },
  { src: 'media/v2.mp4', poster: v2, frame: 'polaroid', label: 'Video 2', focus: '50% 30%' },
  { src: 'media/v3.mp4', poster: v3, frame: 'heart', label: 'Video 3', focus: '50% 52%' },
  { src: 'media/v4.mp4', poster: v4, frame: 'film', label: 'Video 4', focus: '50% 40%' },
];
