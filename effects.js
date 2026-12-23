const finePointer = matchMedia('(pointer: fine) and (hover: hover)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function installEffects() {
  const sections = [...document.querySelectorAll('.pattern')];
  const records = [];
  let pointer = { x: -1000, y: -1000 }, frame = 0, lastMove = 0;
  const makeCanvas = () => document.createElement('canvas');
  function build(rec) {
    const { el, canvas } = rec;
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    for (const c of [canvas, rec.base, rec.lit, rec.glow]) {
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    }
    rec.w = w; rec.h = h; rec.dpr = dpr;
    const bounds = el.getBoundingClientRect();
    const exclusions = [...el.querySelectorAll('h1,h2,h3,h4,p,a,button,input,select,textarea,article,.panel,.sidebar,.filter-panel,.stat,.detail-photo,.eyebrow,[data-clear]')].map(node => {
      const r = node.getBoundingClientRect();
      return { x: r.left - bounds.left - 12, y: r.top - bounds.top - 12, w: r.width + 24, h: r.height + 24 };
    });
    for (const [layer, bright] of [[rec.base, false], [rec.lit, true]]) {
      const ctx = layer.getContext('2d');
      ctx.scale(dpr, dpr);
      const radius = 24, dx = radius * 1.5, dy = radius * Math.sqrt(3);
      for (let col = -1; col * dx < w + radius; col++) {
        for (let row = -1; row * dy < h + dy; row++) {
          const x = col * dx, y = row * dy + (col % 2 ? dy / 2 : 0);
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = Math.PI / 3 * k;
            const px = x + radius * Math.cos(a), py = y + radius * Math.sin(a);
            if (!k) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.strokeStyle = bright ? 'rgba(237,150,46,.92)' : ['#efb77b','#d8b563','#a5be96'][(Math.abs(col * 7 + row * 3)) % 3];
          ctx.lineWidth = bright ? 1.5 : 1;
          if (bright) { ctx.shadowColor = '#ffc066'; ctx.shadowBlur = 9; }
          ctx.stroke();
        }
      }
      ctx.shadowBlur = 0;
      if (!bright) {
        ctx.globalCompositeOperation = 'destination-in';
        const fade = ctx.createLinearGradient(0, 0, w, 0);
        fade.addColorStop(0, 'rgba(0,0,0,.65)');
        fade.addColorStop(.20, 'rgba(0,0,0,.19)');
        fade.addColorStop(.42, 'rgba(0,0,0,0)');
        fade.addColorStop(.58, 'rgba(0,0,0,0)');
        fade.addColorStop(.80, 'rgba(0,0,0,.19)');
        fade.addColorStop(1, 'rgba(0,0,0,.65)');
        ctx.fillStyle = fade; ctx.fillRect(0, 0, w, h);
      }
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      exclusions.forEach(r => ctx.fillRect(r.x, r.y, r.w, r.h));
      ctx.globalCompositeOperation = 'source-over';
    }
    paintBase(rec);
  }
  function paintBase(rec) {
    const ctx = rec.canvas.getContext('2d');
    ctx.clearRect(0, 0, rec.canvas.width, rec.canvas.height);
    ctx.drawImage(rec.base, 0, 0);
  }
  for (const el of sections) {
    const canvas = makeCanvas();
    canvas.className = 'honey-canvas'; canvas.setAttribute('aria-hidden', 'true');
    el.prepend(canvas);
    const rec = { el, canvas, base: makeCanvas(), lit: makeCanvas(), glow: makeCanvas(), alpha: 0, x: 0, y: 0 };
    records.push(rec); build(rec);
  }
  const observer = new ResizeObserver(() => records.forEach(build));
  records.forEach(r => observer.observe(r.el));
  function animate(now) {
    let active = false;
    for (const r of records) {
      const box = r.el.getBoundingClientRect();
      const inside = pointer.x >= box.left && pointer.x <= box.right && pointer.y >= box.top && pointer.y <= box.bottom && now - lastMove < 100;
      const target = inside ? 1 : 0;
      const old = r.alpha;
      r.alpha += (target - r.alpha) * (target ? .23 : .065);
      if (inside) {
        const x = pointer.x - box.left, y = pointer.y - box.top;
        if (old < .02) { r.x = x; r.y = y; }
        r.x += (x - r.x) * .3; r.y += (y - r.y) * .3;
      }
      if (r.alpha > .008 && box.bottom > 0 && box.top < innerHeight) {
        const g = r.glow.getContext('2d'), ctx = r.canvas.getContext('2d'), d = r.dpr;
        g.clearRect(0, 0, r.glow.width, r.glow.height);
        g.globalCompositeOperation = 'source-over'; g.drawImage(r.lit, 0, 0);
        g.globalCompositeOperation = 'destination-in';
        const gradient = g.createRadialGradient(r.x*d, r.y*d, 0, r.x*d, r.y*d, 165*d);
        gradient.addColorStop(0, '#000'); gradient.addColorStop(.55, 'rgba(0,0,0,.65)'); gradient.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gradient; g.fillRect(0, 0, r.glow.width, r.glow.height);
        g.globalCompositeOperation = 'source-over';
        paintBase(r); ctx.globalAlpha = r.alpha; ctx.drawImage(r.glow, 0, 0); ctx.globalAlpha = 1;
        active = true;
      } else if (old > .008) { r.alpha = 0; paintBase(r); }
    }
    frame = active || now - lastMove < 120 ? requestAnimationFrame(animate) : 0;
  }
  function move(e) {
    if (!finePointer.matches || reduced.matches) return;
    pointer = { x: e.clientX, y: e.clientY }; lastMove = performance.now();
    if (!frame) frame = requestAnimationFrame(animate);
  }
  function leave() { pointer = { x: -1000, y: -1000 }; lastMove = -1000; if (!frame) frame = requestAnimationFrame(animate); }
  window.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  window.addEventListener('scroll', leave, { passive: true });
  const stopHero = installHero();
  return () => {
    observer.disconnect(); cancelAnimationFrame(frame);
    window.removeEventListener('pointermove', move);
    document.documentElement.removeEventListener('pointerleave', leave);
    window.removeEventListener('scroll', leave); stopHero();
  };
}

function installHero() {
  const hero = document.querySelector('.hero'), letters = [...document.querySelectorAll('.hero-letter')];
  if (!hero || !finePointer.matches || reduced.matches) return () => {};
  const values = letters.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  let mouse = null, frame = 0;
  function tick() {
    let moving = false;
    letters.forEach((el, i) => {
      const v = values[i], r = el.getBoundingClientRect();
      let tx = 0, ty = 0;
      if (mouse) {
        const dx = r.left + r.width/2 - v.x - mouse.x, dy = r.top + r.height/2 - v.y - mouse.y;
        const dist = Math.hypot(dx, dy) || 1, force = Math.max(0, 1 - dist / 150) * 15;
        tx = dx / dist * force; ty = dy / dist * force;
      }
      v.vx = (v.vx + (tx - v.x) * .13) * .72; v.vy = (v.vy + (ty - v.y) * .13) * .72;
      v.x += v.vx; v.y += v.vy;
      if (Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.vx) + Math.abs(v.vy) > .03 || tx || ty) moving = true;
      else { v.x = v.y = v.vx = v.vy = 0; }
      el.style.transform = 'translate(' + v.x + 'px,' + v.y + 'px)';
    });
    frame = moving ? requestAnimationFrame(tick) : 0;
  }
  const move = e => { mouse = { x: e.clientX, y: e.clientY }; if (!frame) frame = requestAnimationFrame(tick); };
  const leave = () => { mouse = null; if (!frame) frame = requestAnimationFrame(tick); };
  hero.addEventListener('pointermove', move); hero.addEventListener('pointerleave', leave);
  return () => { cancelAnimationFrame(frame); hero.removeEventListener('pointermove', move); hero.removeEventListener('pointerleave', leave); };
}
