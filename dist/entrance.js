(() => {
  const entrance = document.querySelector('#entrance');
  const video = entrance.querySelector('video');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const heading = entrance.querySelector('h1 em');

  // Shelf-center measurements from the delivered 25 fps encodes: frame, x, y, and scale.
  const wide = [
    [7, 1158, 460, .818], [33, 1178, 464, .899], [58, 1188, 465, 1],
    [80, 1194, 475, 1.076], [100, 1246, 478, 1.161], [120, 1251, 485, 1.258],
    [140, 1284, 497, 1.344], [159, 1392, 511, 1.51],
  ];
  const phone = [
    [7, 619, 547, .833], [33, 627, 551, .901], [58, 619, 553, 1],
    [80, 609, 565, 1.075], [100, 655, 567, 1.152], [120, 646, 575, 1.248],
    [140, 668, 590, 1.345], [159, 780, 605, 1.482],
  ];

  const isSlow = connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? '');
  const entryLink = window.location.hash && window.location.hash !== '#entrance';
  if (motion.matches || isSlow || entryLink || !('IntersectionObserver' in window) ||
      !video.canPlayType('video/mp4; codecs="avc1.640028"')) return;

  // The scene engine owns scroll and seeking. The title and progress line follow the presented frame.
  entrance.setAttribute('data-k-hero', '');
  const deadline = setTimeout(() => {
    if (!entrance.classList.contains('k-media-ready')) entrance.classList.add('k-media-failed');
  }, 7000);

  function position(samples, frame) {
    const first = samples[0];
    const last = samples.at(-1);
    if (frame <= first[0]) return first.slice(1);
    if (frame >= last[0]) return last.slice(1);

    const next = samples.findIndex(([number]) => number >= frame);
    const [start, ...from] = samples[next - 1];
    const [end, ...to] = samples[next];
    const fraction = (frame - start) / (end - start);
    return from.map((value, index) => value + (to[index] - value) * fraction);
  }

  function present(time) {
    if (!Number.isFinite(video.duration) || motion.matches || entrance.classList.contains('k-media-failed')) return;
    const portrait = video.videoWidth < video.videoHeight;
    const samples = portrait ? phone : wide;
    const [x, y, scale] = position(samples, Math.round(time * 25));
    const [, restX, restY, restScale] = samples.at(-1);
    heading.style.setProperty('--entry-title-x', `${(x - restX) * (portrait ? .045 : .115)}px`);
    heading.style.setProperty('--entry-title-y', `${(y - restY) * (portrait ? .13 : .18)}px`);
    heading.style.setProperty('--entry-title-scale', String(1 + (scale - restScale) * (portrait ? .07 : .095)));
    entrance.style.setProperty('--entry-progress', String(Math.min(1, time / (video.duration - 1 / 25))));
  }

  for (const event of ['loadeddata', 'error']) {
    video.addEventListener(event, () => clearTimeout(deadline), { once: true });
  }
  video.addEventListener('loadeddata', () => present(video.currentTime), { once: true });
  if ('requestVideoFrameCallback' in video) {
    function onFrame(_, frame) {
      present(frame.mediaTime);
      video.requestVideoFrameCallback(onFrame);
    }
    video.requestVideoFrameCallback(onFrame);
  } else {
    video.addEventListener('seeked', () => present(video.currentTime));
  }
  motion.addEventListener('change', () => {
    if (motion.matches) {
      heading.removeAttribute('style');
      entrance.style.removeProperty('--entry-progress');
    }
    else present(video.currentTime);
  });
})();
