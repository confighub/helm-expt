(function () {
  var root = document.documentElement;
  var tabSeq = 0;

  function readTheme() {
    try {
      var v = localStorage.getItem("confighub-theme");

      return v === "light" || v === "dark" ? v : "system";
    } catch (e) {
      return "system";
    }
  }

  function applyTheme(mode) {
    if (mode === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", mode);

    document.querySelectorAll("[data-theme-switch] button[data-th]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-th") === mode));
    });
  }

  document.querySelectorAll("[data-theme-switch]").forEach(function (sw) {
    sw.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-th]");

      if (!btn) return;
      var mode = btn.getAttribute("data-th");

      try {
        if (mode === "system") localStorage.removeItem("confighub-theme");
        else localStorage.setItem("confighub-theme", mode);
      } catch (err) {
        void err;
      }

      applyTheme(mode);
    });
  });

  applyTheme(readTheme());

  function ensureId(el, prefix) {
    if (!el.id) {
      tabSeq += 1;
      el.id = prefix + "-" + tabSeq;
    }

    return el.id;
  }

  function wireTablistKeyboard(tabs, activateFn) {
    tabs.forEach(function (tab, idx) {
      tab.addEventListener("keydown", function (e) {
        var nextIdx = -1;

        if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = tabs.length - 1;

        if (nextIdx === -1) return;
        e.preventDefault();
        tabs[nextIdx].focus();
        activateFn(tabs[nextIdx]);
      });
    });
  }

  function linkTabsAndPanes(tabs, panes, getTabKey, getPaneKey) {
    tabs.forEach(function (t) {
      var key = getTabKey(t);
      var tid = ensureId(t, "ch-tab");

      panes.forEach(function (p) {
        if (getPaneKey(p) === key) {
          var pid = ensureId(p, "ch-pane");
          t.setAttribute("aria-controls", pid);
          p.setAttribute("role", "tabpanel");
          p.setAttribute("aria-labelledby", tid);
        }
      });
    });
  }

  var clientTabs = document.querySelectorAll("[data-client-tab]");
  var clientPanes = document.querySelectorAll("[data-client-pane]");
  var setClientBtns = document.querySelectorAll("[data-set-client]");
  var hasAgentPane = Boolean(document.querySelector('[data-client-pane="agent"]'));
  var hasAgyPane = Boolean(document.querySelector('[data-client-pane="agy"]'));

  function setClient(c) {
    if (c !== "claude" && c !== "codex" && c !== "agy" && c !== "agent") return;

    if (c === "agent" && !hasAgentPane) {
      c = "claude";
    }
    if (c === "agy" && !hasAgyPane) {
      c = "claude";
    }

    root.setAttribute("data-client", c);

    clientTabs.forEach(function (b) {
      var active = b.getAttribute("data-client-tab") === c;

      b.setAttribute("aria-selected", active ? "true" : "false");
      b.setAttribute("tabindex", active ? "0" : "-1");
    });

    clientPanes.forEach(function (p) {
      p.hidden = p.getAttribute("data-client-pane") !== c;
    });

    setClientBtns.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-set-client") === c ? "true" : "false");
    });

    try {
      localStorage.setItem("confighub-client", c);
    } catch (err) {
      void err;
    }
  }

  var initialClient = "claude";

  try {
    var hashClient =
      (location.hash === "#agent" && hasAgentPane && "agent") ||
      (location.hash === "#agy" && hasAgyPane && "agy") ||
      (location.hash === "#codex" && "codex") ||
      (location.hash === "#claude" && "claude");

    var savedClient = hashClient || localStorage.getItem("confighub-client");

    if (
      savedClient === "codex" ||
      savedClient === "claude" ||
      (savedClient === "agy" && hasAgyPane) ||
      (savedClient === "agent" && hasAgentPane)
    ) {
      initialClient = savedClient;
    }
  } catch (err) {
    void err;
    initialClient = "claude";
  }

  if (clientTabs.length && clientPanes.length) {
    linkTabsAndPanes(
      clientTabs,
      clientPanes,
      function (t) { return t.getAttribute("data-client-tab"); },
      function (p) { return p.getAttribute("data-client-pane"); }
    );

    wireTablistKeyboard(clientTabs, function (t) {
      setClient(t.getAttribute("data-client-tab"));
    });
  }

  if (clientTabs.length || setClientBtns.length) {
    setClient(initialClient);
  }

  clientTabs.forEach(function (b) {
    b.addEventListener("click", function () {
      setClient(b.getAttribute("data-client-tab"));
    });
  });

  setClientBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      setClient(b.getAttribute("data-set-client"));
    });
  });

  var modeButtons = document.querySelectorAll("[data-set-start-mode]");

  function setStartMode(mode) {
    if (mode !== "new" && mode !== "existing") return;
    root.setAttribute("data-start-mode", mode);

    modeButtons.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-set-start-mode") === mode ? "true" : "false");
    });
  }

  modeButtons.forEach(function (b) {
    b.addEventListener("click", function () {
      setStartMode(b.getAttribute("data-set-start-mode"));
    });
  });

  function wireTabPair(tabAttr, paneAttr) {
    var tabs = document.querySelectorAll("[" + tabAttr + "]");
    var panes = document.querySelectorAll("[" + paneAttr + "]");

    if (!tabs.length || !panes.length) return;

    linkTabsAndPanes(
      tabs,
      panes,
      function (t) { return t.getAttribute(tabAttr); },
      function (p) { return p.getAttribute(paneAttr); }
    );

    var activatePair = function (btn) {
      var id = btn.getAttribute(tabAttr);

      tabs.forEach(function (t) {
        var active = t === btn;

        t.setAttribute("aria-selected", active ? "true" : "false");
        t.setAttribute("tabindex", active ? "0" : "-1");
      });

      panes.forEach(function (p) {
        p.hidden = p.getAttribute(paneAttr) !== id;
      });
    };

    var initialBtn = tabs[0];

    tabs.forEach(function (b) {
      if (b.getAttribute("aria-selected") === "true") initialBtn = b;

      b.addEventListener("click", function () {
        activatePair(b);
      });
    });

    wireTablistKeyboard(tabs, activatePair);
    activatePair(initialBtn);
  }

  wireTabPair("data-beat-tab", "data-beat-pane");
  wireTabPair("data-proof-tab", "data-proof-pane");
  wireTabPair("data-cliui-tab", "data-cliui-pane");

  function activateGroupTab(group, tabId) {
    var tabs = group.querySelectorAll("[data-tab]");
    var panes = group.querySelectorAll("[data-pane]");

    tabs.forEach(function (t) {
      var active = t.getAttribute("data-tab") === tabId;

      t.setAttribute("aria-selected", active ? "true" : "false");
      t.setAttribute("tabindex", active ? "0" : "-1");
    });

    panes.forEach(function (p) {
      var active = p.getAttribute("data-pane") === tabId;

      if (p.parentElement && p.parentElement.classList.contains("ch-stage-stack")) {
        p.removeAttribute("hidden");
        p.inert = !active;
        p.setAttribute("aria-hidden", active ? "false" : "true");
      } else {
        p.hidden = !active;
        p.inert = !active;
      }
    });
  }

  document.querySelectorAll("[data-tab-group]").forEach(function (group) {
    var tabs = group.querySelectorAll("[data-tab]");
    var panes = group.querySelectorAll("[data-pane]");

    if (!tabs.length || !panes.length) return;

    linkTabsAndPanes(
      tabs,
      panes,
      function (t) { return t.getAttribute("data-tab"); },
      function (p) { return p.getAttribute("data-pane"); }
    );

    var initialTab = tabs[0].getAttribute("data-tab");

    tabs.forEach(function (t) {
      if (t.getAttribute("aria-selected") === "true") initialTab = t.getAttribute("data-tab");

      t.addEventListener("click", function () {
        activateGroupTab(group, t.getAttribute("data-tab"));
      });
    });

    wireTablistKeyboard(tabs, function (t) {
      activateGroupTab(group, t.getAttribute("data-tab"));
    });

    activateGroupTab(group, initialTab);
  });

  function activateHashTarget() {
    var hash = location.hash;

    if (!hash || hash.length < 2) return;
    var targetId = hash.slice(1);
    var targetEl = document.getElementById(targetId);

    if (!targetEl) return;
    var pane = targetEl.closest("[data-pane]");

    if (!pane) return;
    var group = pane.closest("[data-tab-group]");

    if (!group) return;

    activateGroupTab(group, pane.getAttribute("data-pane"));
    targetEl.scrollIntoView();
  }

  window.addEventListener("hashchange", activateHashTarget);
  activateHashTarget();

  var compareButtons = document.querySelectorAll("[data-compare-mode]");
  var comparePanes = document.querySelectorAll("[data-compare-pane]");

  function setCompareMode(mode) {
    compareButtons.forEach(function (b) {
      var active = b.getAttribute("data-compare-mode") === mode;

      b.setAttribute("aria-pressed", active ? "true" : "false");
    });

    comparePanes.forEach(function (p) {
      var active = p.getAttribute("data-compare-pane") === mode;

      if (p.parentElement && p.parentElement.classList.contains("ch-compare-stack")) {
        p.removeAttribute("hidden");
        p.inert = !active;
        p.setAttribute("aria-hidden", active ? "false" : "true");
      } else {
        p.hidden = !active;
        p.inert = !active;
      }
    });
  }

  if (compareButtons.length && comparePanes.length) {
    setCompareMode("with");

    compareButtons.forEach(function (b) {
      b.addEventListener("click", function () {
        setCompareMode(b.getAttribute("data-compare-mode"));
      });
    });
  }

  root.setAttribute("data-tabs-ready", "1");

  var liveRegion = document.createElement("div");
  liveRegion.className = "ch-sr-only";
  liveRegion.setAttribute("aria-live", "polite");
  liveRegion.setAttribute("role", "status");
  document.body.appendChild(liveRegion);

  function execCommandCopy(text, onDone) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();

    try {
      if (document.execCommand("copy")) onDone();
    } catch (err) {
      void err;
    }

    document.body.removeChild(ta);
  }

  function writeTextWithFallback(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone, function () {
        execCommandCopy(text, onDone);
      });

      return;
    }

    execCommandCopy(text, onDone);
  }

  function wireCopyButton(btn) {
    var origLabel = btn.textContent || "Copy";
    var origAria = btn.getAttribute("aria-label") || "Copy command";
    var resetTimer = null;

    if (!btn.getAttribute("aria-label")) {
      btn.setAttribute("aria-label", origAria);
    }

    btn.addEventListener("click", function () {
      var box = btn.parentElement;
      var code = box ? box.querySelector("code") : null;

      if (!code) return;

      writeTextWithFallback(code.textContent, function () {
        if (resetTimer) clearTimeout(resetTimer);
        btn.textContent = "Copied";
        btn.setAttribute("aria-label", "Copied");
        liveRegion.textContent = "";
        liveRegion.textContent = "Copied to clipboard";

        resetTimer = setTimeout(function () {
          btn.textContent = origLabel;
          btn.setAttribute("aria-label", origAria);
          liveRegion.textContent = "";
          resetTimer = null;
        }, 1400);
      });
    });
  }

  document.querySelectorAll(".snip, .say, .ch-cmd").forEach(function (box) {
    if (box.hasAttribute("data-no-copy") || box.querySelector("[data-copy]")) return;
    var code = box.querySelector("code");

    if (!code) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy-btn";
    btn.setAttribute("data-copy", "");
    var labelEl = box.querySelector(".prompt-label");
    btn.setAttribute("aria-label", labelEl ? "Copy " + labelEl.textContent : "Copy command");
    btn.textContent = "Copy";
    box.appendChild(btn);
  });

  document.querySelectorAll("[data-copy]").forEach(wireCopyButton);

  function readRunbookState() {
    try {
      var raw = localStorage.getItem("confighub-runbook-steps");
      var parsed = raw ? JSON.parse(raw) : {};

      return parsed && Object(parsed) === parsed ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveRunbookState(state) {
    try {
      localStorage.setItem("confighub-runbook-steps", JSON.stringify(state));
    } catch (err) {
      void err;
    }
  }

  function syncRunbookRail(state) {
    document.querySelectorAll("[data-runbook-rail] [data-rail-step]").forEach(function (link) {
      var stepId = link.getAttribute("data-rail-step");
      var done = Boolean(state[stepId]);
      var badge = link.querySelector(".ch-rail-status");
      link.setAttribute("data-done", done ? "true" : "false");

      if (badge) badge.textContent = done ? "Done" : "Todo";
    });
  }

  var runbookChecks = document.querySelectorAll("[data-runbook-check]");

  if (runbookChecks.length) {
    var runbookState = readRunbookState();

    runbookChecks.forEach(function (cb) {
      var stepId = cb.getAttribute("data-runbook-check");
      cb.checked = Boolean(runbookState[stepId]);

      cb.addEventListener("change", function () {
        runbookState[stepId] = cb.checked;
        saveRunbookState(runbookState);
        syncRunbookRail(runbookState);
      });
    });

    syncRunbookRail(runbookState);
  }

  var runbookRail = document.querySelector("[data-runbook-rail]");

  if (runbookRail && "IntersectionObserver" in window) {
    var railLinks = runbookRail.querySelectorAll('a[href^="#"]');

    var railObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var activeHref = "#" + entry.target.id;

        railLinks.forEach(function (link) {
          if (link.getAttribute("href") === activeHref) {
            link.setAttribute("aria-current", "location");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      });
    }, { rootMargin: "-20% 0px -65% 0px" });

    railLinks.forEach(function (link) {
      var targetId = link.getAttribute("href").slice(1);
      var targetSec = document.getElementById(targetId);

      if (targetSec) railObserver.observe(targetSec);
    });
  }

  document.querySelectorAll("[data-filter-group]").forEach(function (bar) {
    var group = bar.getAttribute("data-filter-group");
    var container = document.querySelector('[data-filter-target="' + group + '"]');

    if (!container) return;
    var items = container.querySelectorAll("[data-tags]");
    var buttons = bar.querySelectorAll("[data-filter]");
    var tierButtons = document.querySelectorAll('[data-tier-group="' + group + '"] [data-tier-filter]');
    var searchInput = document.querySelector('[data-story-search="' + group + '"]');
    var countEl = document.querySelector('[data-filter-count="' + group + '"]');
    var countNoun = countEl ? (countEl.getAttribute("data-filter-noun") || "walkthroughs") : "walkthroughs";
    var emptyEl = document.querySelector('[data-filter-empty="' + group + '"]');
    var resetBtn = document.querySelector('[data-story-reset="' + group + '"]');

    var activeJob = "all";
    var activeTier = "all";
    var searchTerm = "";

    var applyFilters = function () {
      var visible = 0;
      var q = searchTerm.trim().toLowerCase();

      items.forEach(function (item) {
        var tags = (item.getAttribute("data-tags") || "").split(/\s+/);
        var tier = item.getAttribute("data-tier") || "";
        var text = (item.textContent || "").toLowerCase();
        var jobOk = activeJob === "all" || tags.indexOf(activeJob) !== -1;
        var tierOk = activeTier === "all" || tier === activeTier;
        var textOk = !q || text.indexOf(q) !== -1;
        var show = jobOk && tierOk && textOk;

        item.hidden = !show;

        if (show) visible += 1;
      });

      if (countEl) countEl.textContent = "Showing " + visible + " of " + items.length + " " + countNoun;

      if (emptyEl) emptyEl.hidden = visible > 0;
    };

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeJob = btn.getAttribute("data-filter") || "all";

        buttons.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });

        applyFilters();
      });
    });

    tierButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeTier = btn.getAttribute("data-tier-filter") || "all";

        tierButtons.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });

        applyFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        searchTerm = searchInput.value || "";
        applyFilters();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        activeJob = "all";
        activeTier = "all";
        searchTerm = "";

        if (searchInput) searchInput.value = "";

        buttons.forEach(function (b) {
          b.setAttribute("aria-pressed", b.getAttribute("data-filter") === "all" ? "true" : "false");
        });

        tierButtons.forEach(function (b) {
          b.setAttribute("aria-pressed", b.getAttribute("data-tier-filter") === "all" ? "true" : "false");
        });

        applyFilters();

        if (searchInput) searchInput.focus();
      });
    }

    if (tierButtons.length || searchInput || countEl) applyFilters();
  });

  var pSel = document.querySelector("[data-recipe-plugin]");
  var sSel = document.querySelector("[data-recipe-starter]");
  var out = document.querySelector("[data-recipe-out]");

  if (pSel && sSel && out) {
    var PLUGINS = {
      nono: { name: "nono sandbox plugin", status: "Early", role: "Runs the coding agent inside an OS-level nono sandbox while recording supported settings edits." },
      claude: { name: "Claude Code plugin", status: "Works", role: "Keeps the request with supported settings edits." },
      codex: { name: "Codex CLI hooks", status: "Works", role: "Records apply_patch and CLI config edits after they run and works with scoped app launchers." },
      daytona: { name: "Daytona sandbox", status: "Works", role: "Runs agent experiments in a disposable cloud sandbox and brings proposed settings back for review." },
      ci: { name: "GitHub Actions CI (plugin diff export)", status: "Works", role: "Headless CI step: clones release branch v0 and exports a redacted Markdown diff from repo-committed records (.cub-mini/changes/ via CUB_MINI_RECORD_IN_REPO=1). See docs/ci-readme.html for ephemeral-hub workflows." }
    };

    var STARTERS = {
      vercel: { name: "Vercel / Next.js starter", cmd: "Try a warmer banner in staging on Vercel, and hold production for my approval.", url: "docs/nextjs-on-vercel.html", label: "Next.js on Vercel guide" },
      web: { name: "Web (.env) starter", hint: "Try the prompt in a local Node app with a heading it reads from .env.", cmd: "Try \"Evening collection\" as the heading. Keep the usual app as it is. I'd like to open the preview again tomorrow.", url: "docs/journeys/existing-app.html#run-a-preview-of-my-app", label: "Local preview guide" },
      daytona: { name: "Daytona settings experiment", cmd: "Try a batch size of 240 in my Daytona sandbox because the queue is backing up. Keep production at 120 and bring the change back for review.", url: "docs/examples/walkthroughs/starter-daytona.html", label: "Daytona experiment guide" },
      fly: { name: "Rails on Fly starter", cmd: "Connect this Rails app with staging and production copies, and hold Fly production for my approval.", url: "docs/rails-on-fly.html", label: "Rails on Fly guide" },
      ssm: { name: "AWS Parameter Store starter", cmd: "Keep our app settings in ConfigHub and deliver approved production values to AWS Parameter Store.", url: "docs/examples/walkthroughs/starter-parameter-store.html", label: "Parameter Store walkthrough" },
      temporal: { name: "Temporal worker starter", cmd: "Rehearse raising the activity retry limit in staging and hold production until I approve.", url: "docs/examples/walkthroughs/starter-temporal-worker.html", label: "Temporal worker walkthrough" },
      "flux-ai": { name: "Flux AI repo starter (+ Flux MCP)", hint: "Pairs Flux CLI or flux-operator-mcp (live cluster state) with ConfigHub (inventory, why-history, and Kustomize OCI approvals) via .claude/settings.json and AGENTS.md.", cmd: "Check live Flux reconciliation status and explain why ORDER_LIMIT differs between staging and production.", url: "docs/examples/walkthroughs/starter-flux-ai.html", label: "AI for Flux walkthrough" },
      "argocd-ai": { name: "Argo CD AI repo starter (+ Argo MCP)", hint: "Pairs Argo CD CLI or argocd-mcp (live Application sync/health) with ConfigHub (Helm & Kustomize inventory, why-history, and Kustomize OCI approvals) via .claude/settings.json and AGENTS.md.", cmd: "Check live Application health and tell me why production replicas differ from staging.", url: "docs/examples/walkthroughs/starter-argocd-ai.html", label: "AI for Argo CD walkthrough" },
      "sveltos-ai": { name: "Sveltos fleet AI partner kit", hint: "Opt-in project-scoped setup (sveltos-ai-setup.sh prototype for sveltosctl ai setup) pairing Sveltos with offline cub sveltos plan and cub config check.", cmd: "Run cub sveltos plan on my-fleet.yaml for staging and prod, check the rendered manifests with cub config check, and explain any exclusions before writing anything.", url: "docs/examples/walkthroughs/starter-sveltos-ai.html", label: "AI for Sveltos walkthrough" },
      gitops: { name: "Argo CD / Flux Kustomize OCI starter", cmd: "Keep our Kustomize overlays in ConfigHub so staging syncs and production waits for approval.", url: "docs/journeys/gitops-app.html", label: "Argo CD & Flux guide" }
    };

    var renderRecipe = function () {
      var p = PLUGINS[pSel.value] || PLUGINS.claude;
      var s = STARTERS[sSel.value] || STARTERS.web;
      var starterSlug = sSel.value || "web";
      var titleEl = out.querySelector("[data-r-title]");
      var statusEl = out.querySelector("[data-r-status]");
      var summaryEl = out.querySelector("[data-r-summary]");
      var boxEl = out.querySelector("[data-r-box]");
      var labelEl = out.querySelector("[data-r-label]");
      var promptEl = out.querySelector("[data-r-prompt]");
      var linkEl = out.querySelector("[data-r-link]");
      var ciLinkEl = out.querySelector("[data-r-cilink]");

      if (titleEl) titleEl.textContent = p.name + " + " + s.name;

      if (statusEl) {
        statusEl.hidden = p.status !== "Early";
      }

      if (pSel.value === "ci") {
        if (summaryEl) summaryEl.textContent = p.role + " Precondition: prior runs recorded edits in-repo for " + s.name + ".";

        if (boxEl) {
          boxEl.classList.remove("say");
          boxEl.classList.add("snip");
        }

        if (labelEl) {
          labelEl.textContent = "GitHub Actions step (" + starterSlug + ")";
        }

        if (promptEl) {
          promptEl.textContent = "[ -d \"$HOME/confighub-mini-plugin\" ] || git clone --depth 1 --branch v0 https://github.com/confighubai/confighub-mini-plugin \"$HOME/confighub-mini-plugin\"\nCUB_MINI_RECORD_IN_REPO=1 \"$HOME/confighub-mini-plugin/plugins/confighub/bin/confighub\" mini changes --export-md \"diff-" + starterSlug + ".md\"";
        }

        if (linkEl) {
          linkEl.href = s.url;
          linkEl.textContent = s.label;
        }

        if (ciLinkEl) ciLinkEl.hidden = false;

        return;
      }

      if (summaryEl) summaryEl.textContent = p.role + (s.hint ? " " + s.hint : "");

      if (boxEl) {
        boxEl.classList.remove("snip");
        boxEl.classList.add("say");
      }

      if (labelEl) {
        labelEl.textContent = "Ask your agent";
      }

      if (promptEl) promptEl.textContent = s.cmd;

      if (linkEl) {
        linkEl.href = s.url;
        linkEl.textContent = s.label;
      }

      if (ciLinkEl) ciLinkEl.hidden = true;
    };

    pSel.addEventListener("change", renderRecipe);
    sSel.addEventListener("change", renderRecipe);
    renderRecipe();
  }

  document.querySelectorAll("[data-story-loop]").forEach(function (loopEl) {
    var toggleBtn = loopEl.querySelector("[data-story-toggle]");
    var replayBtn = loopEl.querySelector("[data-story-replay]");
    var jumpBtns = loopEl.querySelectorAll("[data-story-jump]");
    var reduced = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    var STAGES = [
      { id: "1", ms: 850 },
      { id: "2", ms: 1200 },
      { id: "3", ms: 1050 },
      { id: "4", ms: 1450 },
      { id: "5", ms: 4100 },
      { id: "0", ms: 450 }
    ];

    var stageIndex = 0;
    var timer = null;
    var userPaused = reduced;
    var hoverPaused = false;
    var inView = true;

    function syncUI(stageId) {
      loopEl.setAttribute("data-story-stage", stageId);

      var stageNum = Number(stageId);

      jumpBtns.forEach(function (btn) {
        var target = Number(btn.getAttribute("data-story-jump"));
        var threshold = target === 2 ? 1 : (target === 4 ? 3 : target);
        var active = stageNum >= threshold && stageNum > 0;

        btn.setAttribute("data-active", active ? "true" : "false");
        btn.setAttribute("aria-pressed", String(stageId === String(target)));
      });

      if (toggleBtn) {
        toggleBtn.textContent = userPaused ? "Play" : "Pause";
        toggleBtn.setAttribute("aria-pressed", userPaused ? "true" : "false");
      }
    }

    function clearTimer() {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function scheduleNext() {
      clearTimer();

      if (userPaused || hoverPaused || !inView) return;
      var current = STAGES[stageIndex];

      timer = setTimeout(function () {
        stageIndex = (stageIndex + 1) % STAGES.length;
        syncUI(STAGES[stageIndex].id);
        scheduleNext();
      }, current.ms);
    }

    if (reduced) {
      stageIndex = 4;
      syncUI("5");
    } else {
      stageIndex = 0;
      syncUI("1");
      scheduleNext();
    }

    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          inView = entry.isIntersecting;

          if (inView) scheduleNext();
          else clearTimer();
        });
      }, { threshold: 0.2 });

      obs.observe(loopEl);
    }

    loopEl.addEventListener("mouseenter", function () {
      hoverPaused = true;
      clearTimer();
    });

    loopEl.addEventListener("mouseleave", function () {
      hoverPaused = false;
      scheduleNext();
    });

    loopEl.addEventListener("focusin", function () {
      hoverPaused = true;
      clearTimer();
    });

    loopEl.addEventListener("focusout", function (e) {
      if (e.relatedTarget && loopEl.contains(e.relatedTarget)) return;
      hoverPaused = false;
      scheduleNext();
    });

    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        userPaused = !userPaused;

        if (!userPaused && loopEl.getAttribute("data-story-stage") === "5") {
          stageIndex = 0;
          syncUI("1");
        } else {
          syncUI(loopEl.getAttribute("data-story-stage") || "5");
        }

        scheduleNext();
      });
    }

    if (replayBtn) {
      replayBtn.addEventListener("click", function () {
        userPaused = false;
        hoverPaused = false;
        stageIndex = 0;
        syncUI("1");
        scheduleNext();
      });
    }

    jumpBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var targetId = btn.getAttribute("data-story-jump") || "5";

        userPaused = true;
        clearTimer();

        for (var i = 0; i < STAGES.length; i += 1) {
          if (STAGES[i].id === targetId) {
            stageIndex = i;
            break;
          }
        }

        syncUI(targetId);
      });
    });
  });
})();
