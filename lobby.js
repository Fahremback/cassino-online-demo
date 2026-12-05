"use strict";
document.querySelectorAll(".game-card[data-game]").forEach(card => {
  card.addEventListener("click", () => document.getElementById("game-panel").scrollIntoView({block:"start"}));
});
