"use strict";

function showRollouts(rows) {
  const select = selector => document.querySelector(selector);
  const video = select("video");
  const grid = select("#grid");
  const filters = Array.from(document.querySelectorAll("#filters button"));
  const labels = {pass: "公式成功", close: "位置基準のみ", miss: "両方未達"};
  const group = row => row.predicate_success ? "pass" : row.in_basket ? "close" : "miss";
  const id = row => String(row.init_index).padStart(2, "0");
  const cm = value => (100 * value).toFixed(1) + " cm";
  let visible = rows;
  let current = rows.find(row => row.predicate_success);

  function show(row) {
    current = row;
    const src = "shared-body/" + id(row) + ".mp4";
    if (video.getAttribute("src") !== src) {
      video.pause();
      video.src = src;
      select("#mp4").href = src;
    }
    select("#trial").textContent = "配置 " + id(row);
    select("#outcome").textContent = labels[group(row)];
    select("#lift").textContent = cm(row.max_lift_dz);
    select("#distance").textContent = cm(row.basket_xy_dist);
    select("#actions").textContent = row.n_actions;
    for (const button of grid.children) {
      button.setAttribute("aria-pressed", String(button.textContent === id(row)));
    }
  }

  function filter(key) {
    for (const button of filters) button.setAttribute("aria-pressed", String(button.dataset.group === key));
    visible = rows.filter(row => key === "all" || group(row) === key);
    grid.replaceChildren(...visible.map(row => {
      const button = document.createElement("button");
      button.textContent = id(row);
      button.className = group(row);
      button.title = "配置 " + id(row) + " ・ " + labels[group(row)];
      button.setAttribute("aria-label", button.title);
      button.addEventListener("click", () => show(row));
      return button;
    }));
    show(visible.includes(current) ? current : visible[0]);
  }

  function step(offset) {
    show(visible[(visible.indexOf(current) + offset + visible.length) % visible.length]);
  }

  for (const button of filters) button.addEventListener("click", () => filter(button.dataset.group));
  select("#prev").addEventListener("click", () => step(-1));
  select("#next").addEventListener("click", () => step(1));
  select("#videos").hidden = false;
  select('a[href="#videos"]').hidden = false;
  filter("all");
}
if (window.b0Trials?.length === 50) showRollouts(window.b0Trials);
