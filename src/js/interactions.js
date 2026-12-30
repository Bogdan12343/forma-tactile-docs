import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initInteractions(ui) {
  const header = document.getElementById('site-header');
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const toolbarWrap = document.querySelector('.canvas-toolbar-wrap');

  // Sticky floating pill elevation
  const syncHeader = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 10);
  };
  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });

  // Mobile drawer toggle
  const setDrawerOpen = (open) => {
    if (!mobileDrawer || !mobileToggle) return;
    mobileDrawer.hidden = !open;
    mobileToggle.setAttribute('aria-expanded', String(open));
  };

  mobileToggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = mobileToggle.getAttribute('aria-expanded') === 'true';
    setDrawerOpen(!isOpen);
  });

  mobileDrawer?.querySelectorAll('a, button').forEach((el) => {
    el.addEventListener('click', () => setDrawerOpen(false));
  });

  // Outside click closes popover and mobile drawer
  document.addEventListener('click', (e) => {
    if (toolbarWrap && !toolbarWrap.contains(e.target)) {
      ui.closePopovers();
    }
    if (header && !header.contains(e.target)) {
      setDrawerOpen(false);
    }
  });

  // Escape closes modals, popovers, and mobile drawer
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      ui.closeDemoModal();
      ui.closePopovers();
      setDrawerOpen(false);
    }
  });

  // Restrained GSAP entrance reveals honoring prefers-reduced-motion
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const heroItems = gsap.utils.toArray('.hero-section .reveal');
    if (heroItems.length) {
      gsap.fromTo(
        heroItems,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          stagger: 0.07,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
    }

    const scrollItems = gsap.utils
      .toArray('.reveal')
      .filter((el) => !el.closest('.hero-section'));

    scrollItems.forEach((el) => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            once: true,
          },
        }
      );
    });
  });
}
