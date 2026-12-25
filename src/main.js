import './countdown.js';

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  import('./story.js')
    .then(({ startStory }) => startStory())
    .catch(() => document.documentElement.classList.remove('story'))
    .finally(() => document.documentElement.classList.remove('wait'));
}
