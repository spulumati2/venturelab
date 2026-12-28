// A "Send feedback" link at the foot of each page. It stays hidden until config.js has a form address.
addEventListener("DOMContentLoaded", () => {
  const url = window.VENTURELAB_FEEDBACK_URL, main = document.querySelector("main");
  if (!main || !/^https:\/\//.test(url || "")) return;
  const line = document.createElement("p"), link = document.createElement("a");
  line.className = "feedback";
  link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = "Send feedback";
  line.append(link); main.append(line);
});
