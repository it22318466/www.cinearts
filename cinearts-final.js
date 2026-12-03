(() => {
  const oldCelebrated = "Driven by Strategy, fueled by imagination. We craft cinematic solutions that help Brands stand out and thrive in the digital age";

  function replaceCelebrated() {
    document.querySelectorAll("div, section, p, h1, h2, h3, h4, span").forEach(el => {
      if (el.childElementCount === 0 && (el.textContent || "").trim() === oldCelebrated) {
        el.innerHTML = "Celebrated on Global <em>Stages</em>. Selected for the 99th Oscars, <em>Riverstone</em> delivers unforgettable Cinema.";
      }
    });
    const candidates = [...document.querySelectorAll("div")].filter(el => (el.textContent || "").replace(/\s+/g, " ").trim() === oldCelebrated);
    candidates.sort((a, b) => a.querySelectorAll("*").length - b.querySelectorAll("*").length);
    if (candidates.length) candidates[0].innerHTML = "Celebrated on Global <em>Stages</em>. Selected for the 99th Oscars, <em>Riverstone</em> delivers unforgettable Cinema.";
  }

  function replaceWords() {
    document.querySelectorAll("div, p, h1, h2, h3, h4, span").forEach(el => {
      if (el.childElementCount) return;
      const text = (el.textContent || "").trim();
      if (text === "Productions") el.textContent = "Stories";
      if (text === "Drive") el.innerHTML = "<em>Connect</em>";
      if (text === "results") el.textContent = "every home";
      if (text === "Trusted by over 1000+ brands") el.textContent = "International Film Festivals Award Winning";
    });
  }

  function featuredCards() {
    const section = document.querySelector('[data-framer-name="Section - Featured Works"]');
    if (!section) return;
    let hosts = [];
    section.querySelectorAll("img").forEach(img => {
      const r = img.getBoundingClientRect();
      if (r.width < 100 || r.height < 100) return;
      const host = img.closest('[data-framer-background-image-wrapper="true"]') || img.parentElement;
      if (host && !hosts.includes(host)) hosts.push(host);
    });
    const container = hosts[0]?.parentElement;
    if (!container) return;
    while (hosts.length < 12) {
      const clone = hosts[0].cloneNode(true);
      container.appendChild(clone);
      hosts.push(clone);
    }
    hosts.slice(0, 12).forEach((host, i) => host.querySelectorAll("img").forEach(img => {
      img.src = `/cinearts_assets/Section - 6/${i + 1}.jpg`;
      img.removeAttribute("srcset");
    }));
  }

  function awards() {
    const bottom = document.querySelector('[data-framer-name="Bottom"]');
    if (!bottom) return;
    let strip = bottom.querySelector(".cinearts-award-strip");
    if (!strip) {
      strip = document.createElement("div");
      strip.className = "cinearts-award-strip";
      strip.style.cssText = "position:absolute!important;left:50%!important;top:50px!important;transform:translateX(-50%)!important;width:min(920px,94vw)!important;height:120px!important;overflow:hidden!important;z-index:40!important";
      const track = document.createElement("div");
      track.style.cssText = "display:flex;width:max-content;gap:20px;animation:cinearts-award-scroll 28s linear infinite";
      for (let copy = 0; copy < 2; copy++) {
        const group = document.createElement("div");
        group.style.cssText = "display:flex;gap:10px";
        for (let i = 1; i <= 11; i++) {
          const img = document.createElement("img");
          img.src = `/cinearts_assets/hero/AwardLogo-${String(i).padStart(2, "0")}.png`;
          img.style.cssText = "width:115px;height:120px;object-fit:contain";
          group.appendChild(img);
        }
        track.appendChild(group);
      }
      strip.appendChild(track);
      bottom.appendChild(strip);
      if (!document.getElementById("cinearts-award-animation")) {
        const style = document.createElement("style");
        style.id = "cinearts-award-animation";
        style.textContent = "@keyframes cinearts-award-scroll{from{transform:translateX(0)}to{transform:translateX(calc(-50% - 10px))}}";
        document.head.appendChild(style);
      }
    }
  }

  function media() {
    document.querySelectorAll("video").forEach(v => {
      if (v.closest('[data-framer-name="MP4"]') || (v.currentSrc || v.src || "").includes("TBgjDJOgRo2SqKZzqtftamAick")) {
        v.src = "/cinearts_assets/hero/Reveston_Trailer.mp4";
        v.muted = true; v.loop = true; v.playsInline = true;
        v.load(); v.play().catch(() => {});
      }
    });
  }

  function apply() { replaceCelebrated(); replaceWords(); featuredCards(); awards(); media(); }
  apply();
  window.addEventListener("load", apply);
  document.addEventListener("framer:pageview", apply);
  new MutationObserver(apply).observe(document.documentElement, { childList: true, subtree: true });
})();
