/* ConfigHub swarms page: the console install tabs with their copy button,
   the slide lightbox, and the animated hero topology. No dependencies.

   site.js still wires the .snip copy buttons. This file only touches
   elements marked data-topo-* or data-zoom-*, so the two never fight over
   a button. */
(function () {
  "use strict";

  /* ---------- Console install tabs and copy button ---------- */

  function copyText(text, onDone) {
    function fallback() {
      var area = document.createElement("textarea");

      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();

      try {
        document.execCommand("copy");
        onDone();
      } catch (err) {
        void err;
      }

      document.body.removeChild(area);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone, fallback);

      return;
    }

    fallback();
  }

  document.querySelectorAll("[data-topo-cmd]").forEach(function (box) {
    var tabs = Array.prototype.slice.call(box.querySelectorAll('[role="tab"]'));
    var panel = box.querySelector('[role="tabpanel"]');
    var out = box.querySelector("[data-cmd-out]");
    var copyBtn = box.querySelector("[data-topo-copy]");
    var resetTimer = null;

    if (!tabs.length || !out) return;

    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;

        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
      });

      out.textContent = tab.getAttribute("data-cmd") || "";

      if (panel) panel.setAttribute("aria-labelledby", tab.id);

      if (focus) tab.focus();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () {
        select(tab, false);
      });

      tab.addEventListener("keydown", function (e) {
        var next = null;

        if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        else if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === "Home") next = tabs[0];
        else if (e.key === "End") next = tabs[tabs.length - 1];

        if (!next) return;

        e.preventDefault();
        select(next, true);
      });
    });

    if (!copyBtn) return;

    copyBtn.addEventListener("click", function () {
      copyText(out.textContent, function () {
        if (resetTimer) clearTimeout(resetTimer);

        copyBtn.textContent = "Copied";
        copyBtn.setAttribute("aria-label", "Copied");

        resetTimer = setTimeout(function () {
          copyBtn.textContent = "Copy";
          copyBtn.setAttribute("aria-label", "Copy install command");
          resetTimer = null;
        }, 1400);
      });
    });
  });

  /* ---------- Slide lightbox ---------- */

  function wireZoom(modal, openers) {
    var img = modal.querySelector("[data-zoom-img]");
    var title = modal.querySelector("[data-zoom-title-out]");
    var closeBtn = modal.querySelector("[data-zoom-close]");
    var opener = null;

    if (!img || !closeBtn) return;

    function close() {
      if (modal.hidden) return;

      modal.hidden = true;
      document.documentElement.removeAttribute("data-zoom-open");

      if (opener) opener.focus();

      opener = null;
    }

    function open(btn) {
      var preview = btn.querySelector("img");

      opener = btn;
      img.src = btn.getAttribute("data-zoom-src");
      img.alt = preview ? preview.alt : "";

      if (title) title.textContent = btn.getAttribute("data-zoom-title") || "";

      modal.hidden = false;
      document.documentElement.setAttribute("data-zoom-open", "1");
      closeBtn.focus();
    }

    openers.forEach(function (btn) {
      btn.addEventListener("click", function () {
        open(btn);
      });
    });

    closeBtn.addEventListener("click", close);

    // A click on the dark backdrop closes; a click on the picture does not.
    modal.addEventListener("click", function (e) {
      if (e.target === modal) close();
    });

    document.addEventListener("keydown", function (e) {
      if (modal.hidden) return;

      if (e.key === "Escape") {
        e.preventDefault();
        close();

        return;
      }

      // Close is the only control in the dialog, so Tab stays on it.
      if (e.key === "Tab") {
        e.preventDefault();
        closeBtn.focus();
      }
    });
  }

  var zoomModal = document.querySelector("[data-zoom-modal]");
  var zoomOpeners = Array.prototype.slice.call(document.querySelectorAll("[data-zoom-src]"));

  if (zoomModal && zoomOpeners.length) wireZoom(zoomModal, zoomOpeners);

  /* ---------- Hero topology ---------- */

  var stage = document.querySelector("[data-topo]");

  if (!stage) return;

  var BEAT = 2500;          // four beats of 2.5s
  var CYCLE = 4 * BEAT;     // 10s of motion
  var HOLD = 1800;          // rest on the finished picture before looping
  var TOTAL = CYCLE + HOLD;

  var CAPTIONS = [
    "Claude Code writes timeout: 30s with a reason. ConfigHub checks it and records rev #14.",
    "Codex CLI and Google Antigravity read rev #14 back from ConfigHub. No raw logs land in their context.",
    "Claude Code pushes straight to Dev / Preview. Staging delivers rev #14 via CLI or OCI (no GitOps required; Flux/Argo optional).",
    "Production waits at the Human Gate (Web GUI or cub inbox list; OSC 7501 alerts Rex/Ghostty). Once approved, rev #14 rolls out directly."
  ];

  // When each track draws, in milliseconds from the start of the cycle.
  // Vertical tracks touch ConfigHub; horizontal ones are deployment paths.
  var FLOWS = {
    write: [250, 1150],
    codex: [2700, 3600],
    agy: [2900, 3800],
    devpull: [5100, 5800],
    codexflux: [5200, 5900],
    devpush: [5300, 6200],
    fluxpull: [5900, 6400],
    stagingpull: [6300, 7000],
    fluxstaging: [6400, 6900],
    agygate: [7600, 8000],
    gatecheck: [8000, 8500],
    gateflux: [9000, 9250],
    fluxprod: [9550, 9850]
  };

  // Flux pulls a second time, for production, once the gate opens. The line
  // is already drawn by then, so only the packet travels.
  var REPEATS = {
    fluxpull: [9200, 9550]
  };

  var GATE_APPROVED = 8950;

  function byAttr(attr, value) {
    return stage.querySelector("[" + attr + '="' + value + '"]');
  }

  var tracks = {};

  Object.keys(FLOWS).forEach(function (key) {
    var g = byAttr("data-track", key);
    var flow = g ? g.querySelector(".topo-flow") : null;

    if (!g || !flow) return;

    var length = flow.getTotalLength();

    // One dash as long as the line: sliding it by its own length hides the
    // line, sliding it back draws it. Without this script the line is solid.
    flow.style.strokeDasharray = length + " " + length;

    tracks[key] = {
      g: g,
      flow: flow,
      packet: g.querySelector(".topo-packet"),
      length: length
    };
  });

  var nodes = {};
  var NODE_KEYS = ["claude", "codex", "agy", "gate", "flux", "fluxstaging", "fluxprod", "dev", "staging", "prod"];

  NODE_KEYS.forEach(function (key) {
    var g = byAttr("data-node", key);

    if (g) nodes[key] = { g: g, pill: g.querySelector("[data-pill]") };
  });

  var hub = byAttr("data-node", "hub");
  var revText = stage.querySelector("[data-rev-text]");
  var timeoutOld = stage.querySelector("[data-timeout-old]");
  var timeoutNew = stage.querySelector("[data-timeout-new]");
  var reason = stage.querySelector("[data-reason]");

  var guards = {
    schema: byAttr("data-guard", "schema"),
    audit: byAttr("data-guard", "audit"),
    keys: byAttr("data-guard", "keys")
  };

  var phaseBtns = Array.prototype.slice.call(stage.querySelectorAll("[data-topo-phase]"));
  var toggle = stage.querySelector("[data-topo-toggle]");
  var caption = stage.querySelector("[data-topo-caption]");

  // Writing to the DOM only when a value changes keeps each frame cheap and
  // lets CSS transitions run instead of being restarted 60 times a second.
  var cache = {};

  function put(id, el, kind, value) {
    if (!el || cache[id] === value) return;

    cache[id] = value;

    if (kind === "text") el.textContent = value;
    else el.setAttribute(kind, value);
  }

  function ease(x) {
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function progress(t, span) {
    if (t <= span[0]) return 0;

    if (t >= span[1]) return 1;

    return ease((t - span[0]) / (span[1] - span[0]));
  }

  function between(t, from, to) {
    return t >= from && t < to;
  }

  function setNode(key, state, label) {
    var n = nodes[key];

    if (!n) return;

    put(key + ":s", n.g, "data-s", state);
    put(key + ":pill", n.pill, "text", label);
  }

  function renderTrack(key, t) {
    var tr = tracks[key];
    var p = progress(t, FLOWS[key]);
    var again = REPEATS[key] ? progress(t, REPEATS[key]) : 0;
    var offset = ((1 - p) * tr.length).toFixed(2);
    var along = -1;

    if (p > 0 && p < 1) along = p;
    else if (again > 0 && again < 1) along = again;

    if (cache[key + ":off"] !== offset) {
      cache[key + ":off"] = offset;
      tr.flow.style.strokeDashoffset = offset;
    }

    put(key + ":on", tr.g, "data-on", p > 0 ? "1" : "0");
    put(key + ":done", tr.g, "data-done", p >= 1 ? "1" : "0");

    if (!tr.packet) return;

    put(key + ":pk", tr.packet, "data-on", along >= 0 ? "1" : "0");

    if (along >= 0) {
      var pt = tr.flow.getPointAtLength(along * tr.length);

      tr.packet.setAttribute("cx", pt.x.toFixed(1));
      tr.packet.setAttribute("cy", pt.y.toFixed(1));
    }
  }

  // The whole picture is a function of one number, so jumping to any beat
  // is the same code path as playing through it.
  function render(t) {
    var phase = Math.min(3, Math.floor(t / BEAT));
    var written = t >= FLOWS.write[1];
    var stagingPulling = between(t, FLOWS.fluxpull[0], FLOWS.fluxstaging[1]);
    var prodPulling = between(t, FLOWS.gateflux[1], FLOWS.fluxprod[1]);

    Object.keys(tracks).forEach(function (key) {
      renderTrack(key, t);
    });

    if (tracks.agygate) {
      put("agygate:c", tracks.agygate.g, "data-c", t >= GATE_APPROVED ? "ok" : "hold");
    }

    // Beat 1: the write lands in ConfigHub and the record moves to rev #14.
    put("hub:rev", hub, "data-rev", written ? "14" : "13");
    put("hub:revtext", revText, "text", written ? "rev #14" : "rev #13");
    put("hub:old", timeoutOld, "text", written ? "15s →" : "15s");
    put("hub:new", timeoutNew, "text", written ? "30s" : "");
    put("hub:reason", reason, "text", written ? '"checkout peak load"' : '"launch default"');
    put("guard:schema", guards.schema, "data-on", t >= 1500 ? "1" : "0");
    put("guard:audit", guards.audit, "data-on", t >= 1800 ? "1" : "0");
    put("guard:keys", guards.keys, "data-on", t >= 5000 ? "1" : "0");

    // Agents: each one writes or reads first, then drives its own delivery path.
    if (t < 1950) setNode("claude", "active", "write · timeout: 30s");
    else if (between(t, FLOWS.devpush[0], FLOWS.devpush[1])) setNode("claude", "active", "push · dev");
    else setNode("claude", "ok", "in sync · rev #14");

    if (t < FLOWS.codex[1]) setNode("codex", "idle", "rev #13");
    else if (between(t, FLOWS.codexflux[0], FLOWS.fluxstaging[1])) setNode("codex", "active", "ship · staging");
    else setNode("codex", "ok", "in sync · rev #14");

    if (t < FLOWS.agy[1]) setNode("agy", "idle", "rev #13");
    else if (between(t, FLOWS.agygate[0], FLOWS.fluxprod[1])) setNode("agy", "active", "ship · production");
    else setNode("agy", "ok", "in sync · rev #14");

    // Beat 3: dev takes a direct push, Flux pulls and reconciles staging.
    if (t < FLOWS.devpush[1]) setNode("dev", "idle", "rev #13");
    else setNode("dev", "ok", "live · rev #14");

    if (t < FLOWS.fluxpull[0]) setNode("fluxstaging", "idle", "staging · #13");
    else if (stagingPulling) setNode("fluxstaging", "active", "pull · #14");
    else setNode("fluxstaging", "ok", "staging · #14");

    if (t < FLOWS.stagingpull[1]) setNode("staging", "idle", "rev #13");
    else setNode("staging", "ok", "live · rev #14");

    // Beat 4: production stops at the gate until a person approves.
    if (t < FLOWS.agygate[1]) setNode("gate", "idle", "nothing waiting");
    else if (t < GATE_APPROVED) setNode("gate", "hold", "Waiting · rev #14");
    else setNode("gate", "ok", "Approved · rev #14");

    if (t < FLOWS.gateflux[1]) setNode("fluxprod", "idle", "prod · #13");
    else if (prodPulling) setNode("fluxprod", "active", "pull · #14");
    else setNode("fluxprod", "ok", "prod · #14");

    if (t < FLOWS.fluxprod[1]) setNode("prod", "idle", "rev #13");
    else setNode("prod", "ok", "live · rev #14");

    if (stagingPulling || prodPulling) setNode("flux", "active", "");
    else if (t < FLOWS.fluxpull[0]) setNode("flux", "idle", "");
    else setNode("flux", "ok", "");

    phaseBtns.forEach(function (btn, i) {
      var fill = i < phase ? 1 : i > phase ? 0 : Math.min(1, (t - i * BEAT) / BEAT);
      var fillText = fill.toFixed(3);

      put("phase:" + i, btn, "aria-pressed", i === phase ? "true" : "false");

      if (cache["fill:" + i] !== fillText) {
        cache["fill:" + i] = fillText;
        btn.style.setProperty("--topo-fill", fillText);
      }
    });

    put("caption", caption, "text", CAPTIONS[phase]);
  }

  /* ---------- Playback ---------- */

  var motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduced = !!(motionQuery && motionQuery.matches);

  var t = reduced ? CYCLE : 0;   // reduced motion rests on the finished picture
  var playing = !reduced;
  var visible = !("IntersectionObserver" in window);
  var stopAt = null;             // set while replaying a single beat
  var heldPhase = null;          // the beat a visitor clicked and is inspecting
  var raf = null;
  var last = null;

  function setPlaying(on) {
    playing = on;

    if (toggle) {
      toggle.textContent = on ? "Pause" : "Play";
      toggle.setAttribute("aria-label", on ? "Pause animation" : "Play animation");
    }

    pump();
  }

  function frame(now) {
    raf = null;

    if (!playing || !visible || document.hidden) return;

    if (last !== null) {
      // Cap the step so a background tab does not leap ahead on return.
      t += Math.min(now - last, 100);

      if (stopAt !== null && t >= stopAt) {
        t = stopAt;
        stopAt = null;
        render(t);
        setPlaying(false);

        return;
      }

      if (t >= TOTAL) t -= TOTAL;
    }

    last = now;
    render(t);
    raf = window.requestAnimationFrame(frame);
  }

  function pump() {
    var shouldRun = playing && visible && !document.hidden;

    if (shouldRun && raf === null) {
      last = null;
      raf = window.requestAnimationFrame(frame);
    } else if (!shouldRun && raf !== null) {
      window.cancelAnimationFrame(raf);
      raf = null;
    }
  }

  phaseBtns.forEach(function (btn, i) {
    btn.addEventListener("click", function () {
      var end = (i + 1) * BEAT - 1;

      if (heldPhase === i && !playing && !reduced) {
        // Second click on a held beat replays it once, then holds again.
        t = i * BEAT;
        stopAt = end;
        render(t);
        setPlaying(true);

        return;
      }

      // First click jumps straight to the finished beat and holds there.
      heldPhase = i;
      stopAt = null;
      t = end;
      setPlaying(false);
      render(t);
    });
  });

  if (toggle) {
    toggle.addEventListener("click", function () {
      heldPhase = null;
      stopAt = null;
      setPlaying(!playing);
    });
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      pump();
    }, { threshold: 0.15 }).observe(stage);
  }

  document.addEventListener("visibilitychange", pump);

  if (motionQuery) {
    var onMotionChange = function (e) {
      reduced = e.matches;

      if (reduced) {
        heldPhase = null;
        stopAt = null;
        t = CYCLE;
        setPlaying(false);
        render(t);
      }
    };

    if (motionQuery.addEventListener) motionQuery.addEventListener("change", onMotionChange);
    else if (motionQuery.addListener) motionQuery.addListener(onMotionChange);
  }

  stage.setAttribute("data-topo-ready", "1");
  render(t);
  setPlaying(playing);
})();
