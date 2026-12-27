import { useLayoutEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

export default function useSiteAnimations(rootRef, enabled = true) {
  useLayoutEffect(() => {
    if (!enabled) return undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lenis;
    let tick;
    let removeAnchorListener = () => {};
    let removeTimelineListeners = () => {};
    let disconnectFormObserver = () => {};
    let galleryStartScroll = null;
    const gallery = rootRef.current?.querySelector('#gallery');
    const galleryTrack = rootRef.current?.querySelector('#track');
    const galleryStage = rootRef.current?.querySelector('.gallery-stage');
    const viewportWidth = () => galleryStage?.clientWidth || window.visualViewport?.width || document.documentElement.clientWidth;
    const stageHeight = () => galleryStage?.offsetHeight || window.visualViewport?.height || window.innerHeight;
    const galleryDistance = () => galleryTrack
      ? Math.max(0, Math.ceil(galleryTrack.scrollWidth - viewportWidth()))
      : 0;
    const sizeGalleryForScroll = () => {
      if (!gallery) return;
      if (reducedMotion) {
        gallery.style.height = 'auto';
        if (galleryStage) galleryStage.style.overflowX = 'auto';
      } else {
        gallery.style.height = `${stageHeight() + galleryDistance()}px`;
        if (galleryStage) galleryStage.style.overflowX = '';
      }
    };
    sizeGalleryForScroll();
    let refreshFrame;
    let disposed = false;
    let lastWidth = viewportWidth();
    let lastStageHeight = stageHeight();
    const refreshAfterLayout = () => {
      cancelAnimationFrame(refreshFrame);
      sizeGalleryForScroll();
      refreshFrame = requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!disposed) ScrollTrigger.refresh(true);
      }));
    };
    const onViewportChange = () => {
      const nextWidth = viewportWidth();
      const nextStageHeight = stageHeight();
      if (nextWidth === lastWidth && nextStageHeight === lastStageHeight) return;
      lastWidth = nextWidth;
      lastStageHeight = nextStageHeight;
      refreshAfterLayout();
    };
    window.addEventListener('load', refreshAfterLayout, { once: true });
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('orientationchange', refreshAfterLayout);
    window.visualViewport?.addEventListener('resize', onViewportChange);
    document.fonts?.ready.then(refreshAfterLayout);
    if (!reducedMotion) {
      lenis = new Lenis({ autoRaf: false, lerp: 0.075, wheelMultiplier: 0.9 });
      tick = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      lenis.on('scroll', ScrollTrigger.update);
      const onAnchorClick = (event) => {
        const anchor = event.target.closest('a[href^="#"]');
        const target = anchor && rootRef.current?.querySelector(anchor.getAttribute('href'));
        if (target) {
          event.preventDefault();
          if (target.id === 'gallery' && galleryStartScroll) {
            lenis.scrollTo(galleryStartScroll(), { offset: 0 });
            return;
          }
          lenis.scrollTo(target, ['story', 'hands', 'menu', 'order'].includes(target.id) ? { offset: 0 } : undefined);
        }
      };
      rootRef.current?.addEventListener('click', onAnchorClick);
      removeAnchorListener = () => rootRef.current?.removeEventListener('click', onAnchorClick);
    }

    const context = gsap.context(() => {
      if (reducedMotion) return;
      gsap.utils.toArray('[data-split]').forEach((element) => {
        const words = element.textContent.trim().split(/\s+/);
        const splitWords = words.flatMap((word, index) => {
          const outer = document.createElement('span');
          const inner = document.createElement('span');
          outer.className = 'w';
          inner.textContent = word;
          outer.append(inner);
          return index < words.length - 1 ? [outer, document.createTextNode(' ')] : [outer];
        });
        element.replaceChildren(...splitWords);
        gsap.from(element.querySelectorAll('.w > span'), {
          yPercent: 110,
          stagger: 0.06,
          ease: 'power3.out',
          scrollTrigger: { trigger: element, start: 'top 80%', end: 'top 35%', scrub: true },
        });
      });

      const story = rootRef.current?.querySelector('#story');
      const ownerImage = story?.querySelector('.owner-photo img');
      if (story && ownerImage) {
        gsap.fromTo(ownerImage,
          { yPercent: -8, scale: 1.18 },
          {
            yPercent: 8,
            scale: 1.18,
            ease: 'none',
            scrollTrigger: {
              trigger: story,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
              invalidateOnRefresh: true,
            },
          });
      }

      const hands = rootRef.current?.querySelector('#hands');
      if (hands) {
        const reveal = gsap.timeline({ scrollTrigger: { trigger: hands, start: 'top 88%', end: 'center 35%', scrub: 0.8 } });
        reveal.from(hands.querySelector('.section-kicker'), { x: -28, opacity: 0, ease: 'power2.out' }, 0);
        reveal.from(hands.querySelectorAll('.hands-title-line > span'), {
          yPercent: 120, opacity: 0, stagger: 0.14, ease: 'power3.out',
        }, 0.04);
        reveal.from(hands.querySelectorAll('.hands-lead, .hands-body, .hands-signoff'), {
          y: 38, opacity: 0, stagger: 0.16, ease: 'power2.out',
        }, 0.16);
        reveal.fromTo(hands.querySelector('.hands-photo-grid'),
          { clipPath: 'inset(0 0 100% 0 round 3px)' },
          { clipPath: 'inset(0 0 0% 0 round 3px)', ease: 'power2.out' }, 0);
        const cards = hands.querySelectorAll('.hands-photo');
        reveal.fromTo(cards,
          { y: 110, autoAlpha: 0, scale: 0.88, rotate: (index) => index ? 5 : -5 },
          { y: 0, autoAlpha: 1, scale: 1, rotate: (index) => index ? -1.4 : 1.2, stagger: 0.18, ease: 'power3.out' }, 0.12);
        const cookImages = hands.querySelectorAll('.hands-photo img');
        if (cookImages.length) {
          gsap.fromTo(cookImages,
            { yPercent: -8, scale: 1.18 },
            {
              yPercent: 8,
              scale: 1.18,
              ease: 'none',
              scrollTrigger: {
                trigger: hands,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
                invalidateOnRefresh: true,
              },
            });
        }
      }

      const menu = rootRef.current?.querySelector('#menu');
      if (menu) {
        const menuReveal = gsap.timeline({
          scrollTrigger: {
            trigger: menu,
            start: 'top 82%',
            end: 'center 48%',
            scrub: 0.7,
            invalidateOnRefresh: true,
          },
        });
        menuReveal.fromTo(menu.querySelectorAll('.meal'),
          { y: 72, autoAlpha: 0, scale: 0.97 },
          { y: 0, autoAlpha: 1, scale: 1, ease: 'power2.out' }, 0.12);

        const menuHeading = menu.querySelector('.menu-heading');
        if (menuHeading) {
          const firstLine = menuHeading.querySelector('.menu-title-first');
          const secondLineWords = menuHeading.querySelectorAll('.menu-title-word');
          gsap.set(menuHeading, { y: 18 });
          gsap.set(firstLine, { yPercent: 110 });
          gsap.set(secondLineWords, { yPercent: 110 });

          const titleReveal = gsap.timeline({
            scrollTrigger: {
              trigger: menuHeading,
              start: 'top 82%',
              end: 'top 44%',
              scrub: 0.7,
              invalidateOnRefresh: true,
            },
          });
          titleReveal.to(menuHeading, { y: 0, duration: 1.45, ease: 'power2.out' }, 0);
          titleReveal.to(firstLine, { yPercent: 0, duration: 0.72, ease: 'power3.out' }, 0);
          titleReveal.to(secondLineWords, {
            yPercent: 0,
            duration: 0.58,
            stagger: 0.08,
            ease: 'power3.out',
          }, 0.97);
        }

        menu.querySelectorAll('.meal').forEach((meal) => {
          const headingReveal = gsap.timeline({
            scrollTrigger: {
              trigger: meal,
              start: 'top 82%',
              end: 'top 42%',
              scrub: 0.8,
              invalidateOnRefresh: true,
            },
          });
          headingReveal.fromTo(meal.querySelector('.meal-title-mask h3'),
            { yPercent: 110 },
            { yPercent: 0, duration: 0.75, ease: 'power3.out' }, 0);
          headingReveal.fromTo(meal.querySelector('.meal-hours'),
            { x: 32, autoAlpha: 0 },
            { x: 0, autoAlpha: 1, duration: 0.65, ease: 'power3.out' }, 0.15);

          gsap.fromTo(meal.querySelectorAll('li'),
            { y: 35, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.7,
              stagger: 0.12,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: meal,
                start: 'top 78%',
                end: 'top 30%',
                scrub: 0.8,
                invalidateOnRefresh: true,
              },
            });
        });

        menu.querySelectorAll('.meal-photo').forEach((mealPhoto) => {
          gsap.fromTo(mealPhoto,
            { yPercent: -8, scale: 1.15 },
            {
              yPercent: 8,
              scale: 1.15,
              ease: 'none',
              scrollTrigger: {
                trigger: mealPhoto.parentElement,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
                invalidateOnRefresh: true,
              },
            });
        });
      }

      const yearColumns = rootRef.current?.querySelector('#odo');
      const caption = rootRef.current?.querySelector('#cap');
      const captionStrip = caption?.querySelector('.year-caption-strip');
      if (yearColumns && captionStrip) {
        const yearSection = rootRef.current?.querySelector('#years');
        const yearImageLayers = [...(yearSection?.querySelectorAll('.year-image-layer') || [])];
        const fixedDigits = ['2', '0'].map((digit) => {
          const column = document.createElement('span');
          column.className = 'year-static';
          column.textContent = digit;
          column.setAttribute('aria-hidden', 'true');
          return column;
        });
        const rollingDigits = Array.from({ length: 2 }, () => {
          const column = document.createElement('span');
          column.className = 'col';
          const strip = document.createElement('div');
          for (let digit = 0; digit < 30; digit += 1) {
            const cell = document.createElement('span');
            cell.textContent = String(digit % 10);
            strip.append(cell);
          }
          column.append(strip);
          return column;
        });
        yearColumns.replaceChildren(...fixedDigits, ...rollingDigits);
        const strips = [...yearColumns.querySelectorAll('.col > div')];
        const timelineMarker = rootRef.current?.querySelector('#timeline-marker');
        const timelineTrack = rootRef.current?.querySelector('.year-timeline');
        const timelineRun = timelineTrack?.querySelector('.timeline-run');
        const timelineProgress = rootRef.current?.querySelector('#timeline-progress');
        const timelineMarkerIcon = timelineMarker?.querySelector('svg');
        const finalDot = timelineTrack?.querySelector('.timeline-point:last-child .timeline-dot');
        const timelineRail = timelineTrack?.querySelector('.timeline-rail');
        const glideTimelineMarker = timelineMarker && timelineRun
          ? gsap.quickTo(timelineMarker, 'x', { duration: 0.22, ease: 'power2.out' })
          : null;
        const milestonePoints = [...(timelineTrack?.querySelectorAll('.timeline-point') || [])];
        const milestoneDots = milestonePoints.map((point) => point.querySelector('.timeline-dot'));
        const milestoneLabels = milestonePoints.map((point) => point.querySelector('.timeline-label'));
        if (timelineRail) gsap.set(timelineRail, { scaleX: 0, transformOrigin: 'left center' });
        gsap.set(milestoneDots, { scale: 0, transformOrigin: 'center' });
        gsap.set(milestoneLabels, { y: 10, autoAlpha: 0 });
        if (timelineMarker) gsap.set(timelineMarker, { autoAlpha: 0, scale: 0.72 });
        const scrollCaptionTo = gsap.quickTo(captionStrip, 'yPercent', { duration: 0.62, ease: 'power2.out' });
        if (yearSection) {
          const yearIntro = gsap.timeline({
            scrollTrigger: {
              trigger: yearSection,
              start: 'top 72%',
              end: 'top 18%',
              scrub: 0.7,
              invalidateOnRefresh: true,
            },
          });
          yearIntro.fromTo(yearSection.querySelector('.year-eyebrow'),
            { y: 12, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.42, ease: 'power2.out' }, 0);
          yearIntro.fromTo(yearColumns,
            { y: 28, scale: 0.96, autoAlpha: 0 },
            { y: 0, scale: 1, autoAlpha: 1, duration: 0.62, ease: 'power3.out' }, 0.12);
          yearIntro.fromTo(yearSection.querySelector('.year-since'),
            { y: 12, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.42, ease: 'power2.out' }, 0.38);
          yearIntro.fromTo(caption,
            { y: 16, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.48, ease: 'power2.out' }, 0.52);
        }
        if (timelineTrack && timelineRail) {
          const timelineEntrance = gsap.timeline({
            scrollTrigger: {
              trigger: '#years',
              start: 'top 72%',
              end: 'top 18%',
              scrub: 0.7,
              invalidateOnRefresh: true,
            },
          });
          timelineEntrance.to(timelineRail, { scaleX: 1, duration: 0.8, ease: 'power2.inOut' }, 0);
          timelineEntrance.to(milestoneDots[0], { scale: 1.16, duration: 0.38, ease: 'back.out(1.5)' }, 0.72);
          if (timelineMarker) timelineEntrance.to(timelineMarker, { autoAlpha: 1, scale: 1, duration: 0.38, ease: 'back.out(1.5)' }, 0.72);
          timelineEntrance.to(milestoneLabels[0], { y: 0, autoAlpha: 1, duration: 0.35, ease: 'power2.out' }, 0.84);
          for (let index = 1; index < milestonePoints.length; index += 1) {
            const startAt = 1.14 + (index - 1) * 0.54;
            timelineEntrance.to(milestoneDots[index], { scale: 1, duration: 0.32, ease: 'back.out(1.35)' }, startAt);
            timelineEntrance.to(milestoneLabels[index], { y: 0, autoAlpha: 1, duration: 0.35, ease: 'power2.out' }, startAt + 0.12);
          }
        }
        let completionPlayed = false;
        const state = { year: 2007 };
        const milestones = [
          [2007, '2007. Annapoorani Mess opens its doors in Madurai.'],
          [2014, 'Morning and night, idly, dosa and homely Chettinad food, made fresh every day.'],
          [2020, 'Our trained chefs cook for weddings, functions and every occasion.'],
          [2025, '19 years on, still home-style food, still served with care.'],
        ];
        const timelineMilestoneYears = [2007, 2014, 2020, 2027];
        let activeCaption = -1;
        let activeMilestone = -1;
        const drawYear = () => {
          const clamp = gsap.utils.clamp(0, 1);
          const tensPosition = state.year < 2010
            ? clamp(state.year - 2009)
            : state.year < 2020
              ? 1 + clamp(state.year - 2019)
              : 2;
          const onesPosition = state.year - 2000;
          gsap.set(strips[0], { yPercent: -(tensPosition / 30) * 100 });
          gsap.set(strips[1], { yPercent: -(onesPosition / 30) * 100 });
          yearImageLayers.forEach((layer, index) => {
            if (index === 0) {
              layer.style.setProperty('--wipe', '1');
              return;
            }
            const revealProgress = clamp(state.year - (2007 + index - 1));
            layer.style.setProperty('--wipe', String(revealProgress));
          });
          if (glideTimelineMarker && timelineRun) {
            const progress = gsap.utils.clamp(0, 1, (state.year - 2007) / (2027 - 2007));
            const runWidth = timelineRun.getBoundingClientRect().width || timelineTrack.clientWidth * 0.75;
            const timelineLength = Math.max(0, runWidth - 5);
            glideTimelineMarker(progress * timelineLength);
            if (timelineProgress) gsap.set(timelineProgress, { width: `${progress * timelineLength}px` });
          }
          timelineMarker?.setAttribute('aria-valuenow', String(Math.round(state.year)));
          let captionIndex = 0;
          milestones.forEach(([milestone], index) => {
            if (state.year >= milestone) captionIndex = index;
          });
          if (captionIndex !== activeCaption) {
            activeCaption = captionIndex;
            scrollCaptionTo(-(captionIndex * (100 / milestones.length)));
          }

          let milestoneIndex = 0;
          timelineMilestoneYears.forEach((milestone, index) => {
            if (state.year >= milestone) milestoneIndex = index;
          });
          if (milestoneIndex !== activeMilestone) {
            const crossedMilestone = activeMilestone >= 0;
            activeMilestone = milestoneIndex;
            milestonePoints.forEach((point, index) => point.classList.toggle('is-active', index === milestoneIndex));
            if (crossedMilestone && timelineMarkerIcon) {
              gsap.fromTo(timelineMarkerIcon,
                { y: 0 },
                { y: -4, duration: 0.16, repeat: 1, yoyo: true, ease: 'power2.out', overwrite: true });
            }
          }

          const isComplete = state.year >= 2027;
          if (isComplete && !completionPlayed) {
              completionPlayed = true;
              if (finalDot) gsap.fromTo(finalDot,
                { scale: 1 },
                { scale: 1.22, duration: 0.28, repeat: 1, yoyo: true, ease: 'power2.inOut', overwrite: true });
          } else if (!isComplete && completionPlayed) {
            completionPlayed = false;
          }
        };
        const yearTween = gsap.to(state, { year: 2027, ease: 'none', onUpdate: drawYear,
          scrollTrigger: {
            trigger: '#years',
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.8,
            invalidateOnRefresh: true,
          } });
        drawYear();

        if (timelineRun && timelineMarker) {
          let draggingPin = false;
          let activePointerId = null;

          const progressFromClientX = (clientX) => {
            const rect = timelineRun.getBoundingClientRect();
            const trackLength = Math.max(1, rect.width - 5);
            return gsap.utils.clamp(0, 1, (clientX - (rect.left + 5)) / trackLength);
          };

          const seekTimeline = (progress, immediate = false) => {
            const clamped = gsap.utils.clamp(0, 1, progress);
            const st = yearTween.scrollTrigger;
            state.year = 2007 + clamped * (2027 - 2007);
            drawYear();
            if (st) {
              const targetY = st.start + clamped * (st.end - st.start);
              if (lenis) {
                lenis.scrollTo(targetY, immediate ? { immediate: true } : undefined);
              } else {
                window.scrollTo(0, targetY);
              }
            }
          };

          const onPointerDown = (event) => {
            if (event.button !== 0 && event.pointerType === 'mouse') return;
            event.preventDefault();
            draggingPin = true;
            activePointerId = event.pointerId;
            timelineRun.classList.add('is-dragging');
            timelineRun.setPointerCapture?.(event.pointerId);
            const startedOnMarker = Boolean(event.target.closest('#timeline-marker'));
            seekTimeline(progressFromClientX(event.clientX), startedOnMarker);
          };

          const onPointerMove = (event) => {
            if (!draggingPin || event.pointerId !== activePointerId) return;
            seekTimeline(progressFromClientX(event.clientX), true);
          };

          const endDrag = (event) => {
            if (!draggingPin || (event.pointerId !== undefined && event.pointerId !== activePointerId)) return;
            draggingPin = false;
            activePointerId = null;
            timelineRun.classList.remove('is-dragging');
            if (event.pointerId !== undefined) timelineRun.releasePointerCapture?.(event.pointerId);
          };

          const onMarkerKeyDown = (event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            const step = event.key === 'ArrowRight' ? 1 : -1;
            const nextProgress = (state.year + step - 2007) / (2027 - 2007);
            seekTimeline(nextProgress, false);
          };

          timelineRun.addEventListener('pointerdown', onPointerDown);
          timelineRun.addEventListener('pointermove', onPointerMove);
          timelineRun.addEventListener('pointerup', endDrag);
          timelineRun.addEventListener('pointercancel', endDrag);
          timelineMarker.addEventListener('keydown', onMarkerKeyDown);

          removeTimelineListeners = () => {
            timelineRun.removeEventListener('pointerdown', onPointerDown);
            timelineRun.removeEventListener('pointermove', onPointerMove);
            timelineRun.removeEventListener('pointerup', endDrag);
            timelineRun.removeEventListener('pointercancel', endDrag);
            timelineMarker.removeEventListener('keydown', onMarkerKeyDown);
          };
        }
      }

      const track = galleryTrack;
      if (track) {
        const galleryEntrance = gsap.timeline({
          scrollTrigger: {
            trigger: gallery,
            start: 'top bottom',
            end: 'top top',
            scrub: 0.8,
            invalidateOnRefresh: true,
          },
        });
        galleryEntrance.fromTo(gallery.querySelector('.gallery-head h2'),
          { y: 34, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out' }, 0);
        galleryEntrance.fromTo(gallery.querySelector('.gallery-head .lead'),
          { y: 22, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, 0.16);
        const occasionCards = [...track.querySelectorAll('.occ')];
        galleryEntrance.fromTo(occasionCards,
          { y: 42, autoAlpha: 0, scale: 0.975 },
          { y: 0, autoAlpha: 1, scale: 1, duration: 0.62, stagger: 0.1, ease: 'power3.out' }, 0.22);
        galleryEntrance.fromTo(occasionCards.map((card) => card.querySelector('.occ-media')),
          { clipPath: 'inset(0 0 100% 0)' },
          { clipPath: 'inset(0 0 0% 0)', duration: 0.68, stagger: 0.09, ease: 'power3.out' }, 0.3);
        galleryEntrance.fromTo(occasionCards.map((card) => card.querySelector('.occ-copy')),
          { y: 18, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.48, stagger: 0.09, ease: 'power2.out' }, 0.52);

        const parallaxItems = occasionCards
          .map((card) => {
            const media = card.querySelector('.occ-media');
            const img = media?.querySelector('img');
            if (!media || !img) return null;
            const baseTravel = Number(card.dataset.parallax) || 70;
            const setX = gsap.quickSetter(img, 'x', 'px');
            const getTravel = () => Math.min(baseTravel, media.clientWidth * 0.17);
            setX(-getTravel() / 2);
            return { setX, getTravel };
          })
          .filter(Boolean);

        const galleryTween = gsap.to(track, {
          x: () => -galleryDistance(),
          ease: 'none',
          scrollTrigger: {
            trigger: '#gallery',
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.8,
            invalidateOnRefresh: true,
          },
          onUpdate() {
            const progress = this.progress();
            parallaxItems.forEach(({ setX, getTravel }) => {
              setX((progress - 0.5) * getTravel());
            });
          },
        });
        galleryStartScroll = () => galleryTween.scrollTrigger?.start ?? Math.round(gallery.getBoundingClientRect().top + window.scrollY);
      }

      const orderBand = rootRef.current?.querySelector('.order-band');
      const orderTitle = orderBand?.querySelector('.order-title');
      const orderParagraph = orderBand?.querySelector('.order-copy .lead');
      if (orderBand && orderTitle && orderParagraph) {
        const titleLines = orderTitle.querySelectorAll('.order-title-mask > span, .order-title-mask > em > span');
        const orderTitleReveal = gsap.timeline({
          scrollTrigger: {
            trigger: orderBand,
            start: 'top bottom',
            end: 'top 24%',
            scrub: 0.75,
            invalidateOnRefresh: true,
          },
        });
        orderTitleReveal.fromTo(titleLines[0],
          { clipPath: 'inset(0 50% 0 50%)', rotationX: -12, transformPerspective: 900, transformOrigin: 'center center' },
          { clipPath: 'inset(0 0% 0 0%)', rotationX: 0, duration: 0.78, ease: 'power3.out' }, 0);
        orderTitleReveal.fromTo(titleLines[1],
          { clipPath: 'inset(0 100% 0 0)', rotationX: -12, transformPerspective: 900, transformOrigin: 'left center' },
          { clipPath: 'inset(0 0% 0 0%)', rotationX: 0, duration: 0.78, ease: 'power3.out' }, 0.98);
        orderTitleReveal.fromTo(orderParagraph,
          { y: 24, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.55, ease: 'power2.out' }, 1.9);
      }
      const orderForm = orderBand?.querySelector('.row');
      if (orderBand && orderForm) {
        const formFrame = orderForm.querySelector('.form-frame-path');
        const surface = orderForm.querySelector('.form-surface-reveal');
        const fields = [...orderForm.querySelectorAll('.order-field:not(.order-field-textarea)')];
        const fieldInputs = fields.map((field) => field.querySelector('input'));
        const fieldBorders = fields.map((field) => field.querySelector('.input-border-draw'));
        const textareaField = orderForm.querySelector('.order-field-textarea');
        const textarea = textareaField?.querySelector('textarea');
        const textareaFrame = textareaField?.querySelector('.textarea-frame-path');
        const submitButton = orderForm.querySelector('.form-footer button');
        let frameLength = Math.max(1, formFrame?.getTotalLength?.() ?? 1);
        let textareaFrameLength = Math.max(1, textareaFrame?.getTotalLength?.() ?? 1);

        // Establish every hidden state before building the one form timeline.
        gsap.set(orderForm, { y: 25, autoAlpha: 0 });
        gsap.set(formFrame, { strokeDasharray: frameLength, strokeDashoffset: frameLength });
        gsap.set(surface, { clipPath: 'inset(0 0 100% 0)' });
        gsap.set(fieldInputs, { y: 25, autoAlpha: 0, clipPath: 'inset(0 0 100% 0)' });
        gsap.set(fieldBorders, { clipPath: 'inset(0 100% 0 0)' });
        gsap.set(textarea, { y: 25, autoAlpha: 0, clipPath: 'inset(0 0 100% 0)' });
        gsap.set(textareaFrame, { strokeDasharray: textareaFrameLength, strokeDashoffset: textareaFrameLength });
        gsap.set(submitButton, { y: 25, autoAlpha: 0 });

        const formReveal = gsap.timeline({
          scrollTrigger: {
            trigger: orderForm,
            start: 'top bottom',
            end: 'top 24%',
            scrub: 0.75,
            invalidateOnRefresh: true,
          },
        });
        formReveal.to(orderForm, { y: 0, autoAlpha: 1, duration: 0.42, ease: 'power3.out' }, 0);
        formReveal.to(formFrame, { strokeDashoffset: 0, duration: 0.86, ease: 'power2.inOut' }, 0.12);
        formReveal.to(surface, { clipPath: 'inset(0 0 0% 0)', duration: 0.72, ease: 'power3.inOut' }, 0.72);

        fields.forEach((field, index) => {
          const start = 1.48 + index * 0.12;
          formReveal.to(fieldBorders[index], { clipPath: 'inset(0 0% 0 0)', duration: 0.52, ease: 'power2.out' }, start);
          formReveal.to(fieldInputs[index], {
            y: 0, autoAlpha: 1, clipPath: 'inset(0 0 0% 0)', duration: 0.5, ease: 'power2.out',
          }, start + 0.08);
        });

        formReveal.to(textareaFrame, { strokeDashoffset: 0, duration: 0.72, ease: 'power2.inOut' }, 2.2);
        formReveal.to(textarea, {
          y: 0, autoAlpha: 1, clipPath: 'inset(0 0 0% 0)', duration: 0.56, ease: 'power2.out',
        }, 2.68);
        formReveal.fromTo(submitButton,
          { y: 25, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.48, ease: 'power2.out', immediateRender: false }, 3.28);

        const syncFrameDash = () => {
          const nextFrameLength = Math.max(1, formFrame?.getTotalLength?.() ?? frameLength);
          const nextTextareaLength = Math.max(1, textareaFrame?.getTotalLength?.() ?? textareaFrameLength);
          if (formFrame && nextFrameLength !== frameLength) {
            const currentOffset = Number(gsap.getProperty(formFrame, 'strokeDashoffset')) || 0;
            const ratio = frameLength > 0 ? currentOffset / frameLength : 0;
            frameLength = nextFrameLength;
            gsap.set(formFrame, {
              strokeDasharray: frameLength,
              strokeDashoffset: frameLength * ratio,
            });
          }
          if (textareaFrame && nextTextareaLength !== textareaFrameLength) {
            const currentOffset = Number(gsap.getProperty(textareaFrame, 'strokeDashoffset')) || 0;
            const ratio = textareaFrameLength > 0 ? currentOffset / textareaFrameLength : 0;
            textareaFrameLength = nextTextareaLength;
            gsap.set(textareaFrame, {
              strokeDasharray: textareaFrameLength,
              strokeDashoffset: textareaFrameLength * ratio,
            });
          }
        };

        if (typeof ResizeObserver !== 'undefined') {
          const formResizeObserver = new ResizeObserver(syncFrameDash);
          formResizeObserver.observe(orderForm);
          if (textareaField) formResizeObserver.observe(textareaField);
          disconnectFormObserver = () => formResizeObserver.disconnect();
        }
      }

    }, rootRef);

    return () => {
      disposed = true;
      cancelAnimationFrame(refreshFrame);
      window.removeEventListener('load', refreshAfterLayout);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('orientationchange', refreshAfterLayout);
      window.visualViewport?.removeEventListener('resize', onViewportChange);
      context.revert();
      removeTimelineListeners();
      disconnectFormObserver();
      if (lenis) {
        gsap.ticker.remove(tick);
        removeAnchorListener();
        lenis.destroy();
      }
      if (reducedMotion && galleryStage) galleryStage.style.overflowX = '';
      if (gallery) gallery.style.height = '';
    };
  }, [rootRef, enabled]);
}
