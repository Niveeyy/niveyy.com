// Your own song slides in between two streamed ones, driven by scrolling
{
  const list = $("playlist"); let top = 0, height = 0;
  const measure = () => { const r = list.getBoundingClientRect(); top = r.top + scrollY; height = r.height; };
  const step = () => {
    const p = calm ? 1 : Math.min(1, Math.max(0, (scrollY + innerHeight - top - height * .55) / (innerHeight * .38)));
    list.style.setProperty("--p", p.toFixed(3)); list.classList.toggle("playing", p > .97);
  };
  new ResizeObserver(() => { measure(); step(); }).observe(document.body);
  addEventListener("scroll", step, { passive: true });
}
