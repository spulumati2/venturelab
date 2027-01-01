(() => {
  const steps = [
    [null, "Welcome to VentureLab", "A place to practice investing with pretend money. Nothing to pay and nothing to lose."],
    [".start", "New to this?", "Open this for three steps that explain the basic ideas."],
    [".more", "Other markets", "Open this for bonds, crypto, property and more."]
  ];
  document.getElementById("tourBtn").addEventListener("click", () => Tour.start("home", steps));
})();
