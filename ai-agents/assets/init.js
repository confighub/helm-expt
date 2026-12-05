(function () {
  var root = document.documentElement;
  var theme = null;
  var client = null;

  root.setAttribute("data-js", "1");

  try {
    theme = localStorage.getItem("confighub-theme");
  } catch (err) {
    void err;
    theme = null;
  }

  if (theme === "light" || theme === "dark") {
    root.setAttribute("data-theme", theme);
  }

  if (location.hash === "#codex") {
    client = "codex";
  } else {
    try {
      client = localStorage.getItem("confighub-client");
    } catch (err) {
      void err;
      client = null;
    }
  }

  if (client !== "codex" && client !== "claude") {
    client = "claude";
  }

  root.setAttribute("data-client", client);
})();
