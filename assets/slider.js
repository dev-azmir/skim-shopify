(function () {
  const SWIPE_DISTANCE = 50;

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function createSlider(root) {
    const slides = Array.from(root.querySelectorAll("[data-slide]"));
    if (slides.length < 2) return null;

    const dots = Array.from(root.querySelectorAll("[data-slide-dot]"));
    const current = root.querySelector("[data-slide-current]");
    const toggle = root.querySelector("[data-slide-toggle]");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const speed = parseInt(root.dataset.speed, 10) || 6000;

    let autoplay = root.dataset.autoplay === "true" && !reduceMotion;
    let index = Math.max(0, slides.findIndex((s) => s.classList.contains("is-active")));
    let timer = null;
    let startedAt = 0;
    let remaining = speed;
    const holds = new Set();

    function isRunning() {
      return autoplay && holds.size === 0;
    }

    function schedule() {
      clearTimeout(timer);
      if (!isRunning()) return;
      startedAt = Date.now();
      timer = setTimeout(() => go(index + 1), remaining);
    }

    function updateState() {
      root.classList.toggle("is-playing", autoplay);
      root.classList.toggle("is-paused", autoplay && holds.size > 0);
      root.classList.toggle("is-stopped", !autoplay);
      if (toggle) toggle.setAttribute("aria-label", autoplay ? "Pause slideshow" : "Play slideshow");
    }

    function hold(reason) {
      if (holds.has(reason)) return;
      if (isRunning()) {
        clearTimeout(timer);
        remaining = Math.max(0, remaining - (Date.now() - startedAt));
      }
      holds.add(reason);
      updateState();
    }

    function release(reason) {
      if (!holds.delete(reason)) return;
      updateState();
      schedule();
    }

    function go(next) {
      next = (next + slides.length) % slides.length;
      if (next !== index) {
        const from = slides[index];
        const to = slides[next];
        from.classList.remove("is-active");
        from.setAttribute("aria-hidden", "true");
        from.inert = true;
        to.classList.add("is-active");
        to.removeAttribute("aria-hidden");
        to.inert = false;
        dots.forEach((dot, i) => {
          dot.classList.toggle("is-active", i === next);
          if (i === next) dot.setAttribute("aria-current", "true");
          else dot.removeAttribute("aria-current");
        });
        root.classList.toggle("is-dark", to.dataset.color === "dark");
        if (current) current.textContent = pad(next + 1);
        index = next;
      }
      remaining = speed;
      schedule();
    }

    const onClick = (event) => {
      if (event.target.closest("[data-slide-prev]")) go(index - 1);
      else if (event.target.closest("[data-slide-next]")) go(index + 1);
      else if (event.target.closest("[data-slide-dot]")) {
        go(parseInt(event.target.closest("[data-slide-dot]").dataset.slideDot, 10));
      } else if (event.target.closest("[data-slide-toggle]")) {
        autoplay = !autoplay;
        remaining = speed;
        updateState();
        schedule();
      }
    };

    const onKeydown = (event) => {
      if (event.key === "ArrowLeft") go(index - 1);
      else if (event.key === "ArrowRight") go(index + 1);
      else return;
      event.preventDefault();
    };

    let touchX = null;
    let touchY = null;
    const onTouchStart = (event) => {
      touchX = event.touches[0].clientX;
      touchY = event.touches[0].clientY;
      hold("touch");
    };
    const onTouchEnd = (event) => {
      if (touchX !== null) {
        const dx = event.changedTouches[0].clientX - touchX;
        const dy = event.changedTouches[0].clientY - touchY;
        if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? index + 1 : index - 1);
      }
      touchX = touchY = null;
      release("touch");
    };

    const onEnter = () => hold("hover");
    const onLeave = () => release("hover");
    const onFocusIn = () => hold("focus");
    const onFocusOut = (event) => {
      if (!root.contains(event.relatedTarget)) release("focus");
    };
    const onVisibility = () => (document.hidden ? hold("hidden") : release("hidden"));

    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKeydown);
    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchend", onTouchEnd);
    root.addEventListener("touchcancel", onTouchEnd);
    root.addEventListener("mouseenter", onEnter);
    root.addEventListener("mouseleave", onLeave);
    root.addEventListener("focusin", onFocusIn);
    root.addEventListener("focusout", onFocusOut);
    document.addEventListener("visibilitychange", onVisibility);

    updateState();
    schedule();

    return {
      slides,
      goTo(slide) {
        const i = slides.indexOf(slide);
        if (i > -1) go(i);
      },
      hold,
      release,
      destroy() {
        clearTimeout(timer);
        root.removeEventListener("click", onClick);
        root.removeEventListener("keydown", onKeydown);
        root.removeEventListener("touchstart", onTouchStart);
        root.removeEventListener("touchend", onTouchEnd);
        root.removeEventListener("touchcancel", onTouchEnd);
        root.removeEventListener("mouseenter", onEnter);
        root.removeEventListener("mouseleave", onLeave);
        root.removeEventListener("focusin", onFocusIn);
        root.removeEventListener("focusout", onFocusOut);
        document.removeEventListener("visibilitychange", onVisibility);
      },
    };
  }

  function initAll(scope) {
    scope.querySelectorAll("[data-hero-slider]").forEach((root) => {
      if (root._slider) root._slider.destroy();
      root._slider = createSlider(root);
    });
  }

  function sliderFor(target) {
    const root = target && target.closest && target.closest("[data-hero-slider]");
    return root && root._slider ? root._slider : null;
  }

  function start() {
    initAll(document);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  document.addEventListener("shopify:section:load", (event) => initAll(event.target));

  document.addEventListener("shopify:section:unload", (event) => {
    event.target.querySelectorAll("[data-hero-slider]").forEach((root) => {
      if (root._slider) root._slider.destroy();
    });
  });

  document.addEventListener("shopify:block:select", (event) => {
    const slider = sliderFor(event.target);
    if (!slider) return;
    slider.hold("editor");
    slider.goTo(event.target.closest("[data-slide]"));
  });

  document.addEventListener("shopify:block:deselect", (event) => {
    const slider = sliderFor(event.target);
    if (slider) slider.release("editor");
  });
})();
