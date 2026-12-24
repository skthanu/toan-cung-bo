// Nghé Bô (cùng nét vẽ với app Bi Bô) và các biểu tượng nút.
(function (root) {
  const { h } = root.Core;
  const BODY = `
    <path d="M62 244c-10-54 14-92 58-92s68 38 58 92z" fill="#66779F"/>
    <path d="M92 244c-4-36 6-58 28-58s32 22 28 58z" fill="#8E9DC0"/>
    <path d="M66 244c-4-20 4-32 18-32s20 12 17 32z" fill="#56658B"/><path d="M174 244c4-20-4-32-18-32s-20 12-17 32z" fill="#56658B"/>
    <path d="M65 236h36v8H65zM139 236h36v8h-36z" fill="#2B3350"/>
    <path d="M78 164c26 16 58 16 84 0l4 14c-30 18-62 18-92 0z" fill="#E8353F"/>
    <path d="M128 180l22 30-20 2-14-30z" fill="#C4222F"/>
`, HEAD = `
    <g class="ear-l"><path d="M60 76C34 58 12 62 6 74c4 22 28 32 56 26z" fill="#66779F"/><path d="M54 80C38 70 24 70 18 76c6 12 20 16 38 14z" fill="#FFB3B8"/></g>
    <g class="ear-r"><path d="M180 76c26-18 48-14 54-2-4 22-28 32-56 26z" fill="#66779F"/><path d="M186 80c16-10 30-10 36-4-6 12-20 16-38 14z" fill="#FFB3B8"/></g>
    <path d="M120 28c44 0 66 26 66 66 0 48-26 78-66 78s-66-30-66-78c0-40 22-66 66-66z" fill="#7486B0"/>
    <path d="M98 34c4-16 14-22 24-22-4 6-2 10 2 12 6-6 14-6 20-2-6 2-6 8-4 14-12-6-30-6-42-2z" fill="#3C4768"/>
    <path d="M120 112c34 0 52 12 52 32 0 22-22 34-52 34s-52-12-52-34c0-20 18-32 52-32z" fill="#FFD9C9"/>
    <ellipse cx="102" cy="131" rx="6" ry="4.5" fill="#B4675F"/><ellipse cx="138" cy="131" rx="6" ry="4.5" fill="#B4675F"/>
`, FEATURES = `
    <g class="mouth-shut"><path d="M100 150c10 12 30 12 40 0" fill="none" stroke="#7A3A3A" stroke-width="5" stroke-linecap="round"/></g>
    <g class="mouth-open"><path d="M98 147h44c0 32-44 32-44 0z" fill="#8E2F3C"/><path d="M108 164c6-8 18-8 24 0-6 8-18 8-24 0z" fill="#FF8C94"/></g>
    <g class="eyes-open"><ellipse cx="88" cy="88" rx="12" ry="15" fill="#1B2347"/><ellipse cx="152" cy="88" rx="12" ry="15" fill="#1B2347"/>
      <circle cx="92" cy="82" r="5" fill="#fff"/><circle cx="156" cy="82" r="5" fill="#fff"/></g>
    <g class="eyes-shut" fill="none" stroke="#1B2347" stroke-width="6" stroke-linecap="round"><path d="M76 92c6-12 18-12 24 0"/><path d="M140 92c6-12 18-12 24 0"/></g>
    <ellipse cx="68" cy="112" rx="10" ry="7" fill="#FF9DA5" opacity=".7"/><ellipse cx="172" cy="112" rx="10" ry="7" fill="#FF9DA5" opacity=".7"/>`;

  const HORN = ["M74 54C46 52 34 34 40 12c10 16 26 20 46 22z", "M166 54c28-2 40-20 34-42-10 16-26 20-46 22z"];
  const SVG = `<svg viewBox="0 0 240 250"><g class="calf-body">${BODY}</g><g class="calf-head"><path d="${HORN[0]}" fill="#FFE9B8"/><path d="${HORN[1]}" fill="#FFE9B8"/>${HEAD}${FEATURES}</g></svg>`;
  // mood: "" | "happy" | "sleep"
  const calf = (mood = "") => h("div.calf" + (mood ? "." + mood : ""), { "aria-hidden": "true", html: SVG });

  const ICON = {
    lock: '<path d="M7.500 11V8a4.500 4.500 0 0 1 9 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/><rect x="4.500" y="10.500" width="15" height="10.500" rx="2.500" fill="currentColor"/>',
    speaker: '<path d="M4 9v6h4l6 5V4L8 9z" fill="currentColor"/><path d="M17 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    next: '<path d="M8 4l9 8-9 8" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>',
    back: '<path d="M16 4L7 12l9 8" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>',
    again: '<path d="M19.5 12a7.5 7.5 0 1 1-2.6-5.7" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/><path d="M20.6 2.4v6.4h-6.4z" fill="currentColor"/>',
    wipe: '<path d="M9 5h11v14H9l-6-7z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M11.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    check: '<path d="M4.5 13l5 5.5L20 6.5" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  };
  const icon = name => h("span.icon", { "aria-hidden": "true", html: `<svg viewBox="0 0 24 24">${ICON[name]}</svg>` });


  root.Bo = { calf, icon };
})(window);
