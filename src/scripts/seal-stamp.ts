// The only script on the site: strike each seal once as it scrolls into view.
// Seals stay visible unless everything below succeeds, and under reduced motion nothing runs.
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduce && 'IntersectionObserver' in window) {
  try {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.stamp = 'struck';
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.6 },
    );
    const pending = [...document.querySelectorAll<HTMLElement>('.seal')].filter((seal) => {
      const box = seal.getBoundingClientRect();
      return box.bottom <= 0 || box.top >= window.innerHeight;
    });
    for (const seal of pending) {
      seal.dataset.stamp = 'pending';
      observer.observe(seal);
    }
    document.documentElement.classList.add('js');
  } catch {
    for (const seal of document.querySelectorAll<HTMLElement>('.seal')) delete seal.dataset.stamp;
  }
}
