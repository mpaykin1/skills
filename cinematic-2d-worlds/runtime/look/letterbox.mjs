// LOOK · letterbox — киноформат 2.39:1: мягкие чёрные полосы сверху и снизу (на портрете — по бокам не режем, только сверху/снизу).
// Полосы плавно «въезжают» при старте (LERP), картинка под ними не растягивается.
export default {
  id: "letterbox",
  order: 90,
  install({ canvas }) {
    const bars = ["top", "bottom"].map(side => {
      const el = document.createElement("div");
      el.dataset.look = "letterbox";
      el.style.cssText = `position:absolute;left:0;right:0;${side}:0;height:0;background:#000;pointer-events:none`;
      canvas.parentElement.insertBefore(el, document.querySelector("header"));
      return el;
    });
    let target = 0, current = 0;
    return {
      resize(width, height) {
        const want = width / 2.39;
        target = width > height ? Math.max(0, (height - want) / 2) : height * 0.09;
      },
      update(dt) {
        current += (target - current) * (1 - Math.exp(-2.2 * dt));
        for (const el of bars) el.style.height = current.toFixed(1) + "px";
      }
    };
  }
};
