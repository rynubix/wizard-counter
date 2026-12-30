// Button feedback. Sinking under the finger is plain CSS (:active). A tap redraws the screen, so
// everything that happens on release is started here, on the freshly drawn button.
const Fx = {
  calm: matchMedia('(prefers-reduced-motion: reduce)'),

  play(el, name) {
    if (!el) return;
    el.classList.remove(name); void el.getBoundingClientRect(); el.classList.add(name);
    el.addEventListener('animationend', () => el.classList.remove(name), { once: true });
  },

  // A handful of little stars flying out from a button.
  stars(box, color, count, layer) {
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    const sky = document.createElement('div');
    sky.className = 'sparks'; sky.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < count; i++) {
      const a = (i + Math.random() * 0.6) / count * 2 * Math.PI, star = document.createElement('i');
      // start on the button's edge, so that the stars are not hidden by the thumb
      const sx = Math.cos(a) * box.width / 2, sy = Math.sin(a) * box.height / 2, far = 26 + Math.random() * 26;
      star.style.cssText = `left:${x + sx}px;top:${y + sy}px;background:${color};--x:${Math.cos(a) * far}px;--y:${Math.sin(a) * far}px;--s:${0.6 + Math.random() * 0.7}`;
      sky.append(star);
    }
    layer.append(sky);
    setTimeout(() => sky.remove(), 700);
  },

  // Called after the redraw. `box` is where the button was, `d` its data attributes.
  tapped(id, box, d, big, color, layer) {
    if (Fx.calm.matches) return;
    const el = id && document.getElementById(id);
    Fx.play(el, 'tap');
    if (d.v && el?.parentElement.classList.contains('step')) Fx.play(el.parentElement.querySelector('output'), d.v > 0 ? 'up1' : 'down1');
    if (d.act === 'trump') Fx.play(document.querySelector('.moon'), 'pulse');
    if (big || color) Fx.stars(box, color ?? 'var(--gold)', big ? 12 : 8, layer);
  },
};
// iPhones only show :active when the page listens for touches.
document.addEventListener('touchstart', () => {}, { passive: true });
