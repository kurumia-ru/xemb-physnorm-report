"use strict";

const gallery = document.querySelector("#gallery");
const picker = document.querySelector("#init");
const play = document.querySelector("#play");
const timeline = document.querySelector("#time");
const clock = document.querySelector("#clock");
const speed = document.querySelector("#speed");
const message = document.querySelector("#message");
const examples = document.querySelectorAll("#examples button");
const descriptions = {
  35: "指幅が初めて6.5 cm以下になった時の手先と缶の水平距離は、タスク1で2.1 cm、平均で7.7 cm、タスク2で9.2 cm。",
  41: "平均では缶が24.0 cm上がり、籠に入った。単独の2条件では、上昇はどちらも1.2 cmにとどまった。",
  36: "全条件で缶が20 cm以上上がった。最後に缶をどこへ置いたかで判定が分かれた。"
};

const clips = [
  {key: "only1", title: "タスク1のみ", color: "one"},
  {key: "mean12", title: "2タスク平均", color: "mean"},
  {key: "only2", title: "タスク2のみ", color: "two"}
];
let playing = false;
let generation = 0;

function setPosition(value) {
  timeline.value = value;
  clock.value = Number(value).toFixed(1) + " 秒";
}

function pauseAll() {
  generation++;
  playing = false;
  play.textContent = "▶ 3本を再生";
  for (const clip of clips) clip.video.pause();
}

function seek(value) {
  setPosition(value);
  for (const clip of clips) {
    clip.video.currentTime = Math.min(value, clip.duration);
  }
}

function followPlayback() {
  if (!playing) return;
  const active = clips.filter(clip => !clip.video.paused);
  if (!active.length) {
    pauseAll();
    return;
  }
  const position = Math.max(...active.map(clip => clip.video.currentTime));
  setPosition(position);
  requestAnimationFrame(followPlayback);
}

async function playTogether() {
  if (playing) {
    pauseAll();
    return;
  }
  if (timeline.valueAsNumber >= Number(timeline.max) - 0.05) seek(0);
  const start = timeline.valueAsNumber;
  const id = ++generation;
  playing = true;
  play.textContent = "Ⅱ 一時停止";
  message.textContent = "";
  try {
    seek(start);
    const remaining = clips.filter(clip => clip.duration > start);
    await Promise.all(remaining.map(clip => clip.video.play()));
    if (generation === id) followPlayback();
  } catch (error) {
    if (generation !== id) return;
    pauseAll();
    message.textContent = "一括再生ができませんでした。各動画の再生ボタンをお試しください。";
  }
}

function showTrial(index) {
  pauseAll();
  const number = String(index).padStart(2, "0");
  picker.value = number;
  message.textContent = "";
  for (const button of examples) {
    button.setAttribute("aria-pressed", Number(button.dataset.index) === index);
  }
  let passed = 0;
  for (const clip of clips) {
    const row = trials[clip.key][index];
    const badge = clip.figure.querySelector("span");
    const [lift, distance] = clip.figure.querySelectorAll("dd");
    if (row.predicate_success) passed++;
    badge.textContent = row.predicate_success ? "公式成功" : row.in_basket ? "位置のみ" : "失敗";
    badge.className = row.predicate_success ? "ok" : row.in_basket ? "placed" : "";
    lift.textContent = (100 * row.max_lift_dz).toFixed(1) + " cm";
    distance.textContent = (100 * row.basket_xy_dist).toFixed(1) + " cm";
    clip.duration = row.n_actions / 20;
    clip.video.setAttribute("aria-label", clip.title + "、初期状態" + number);
    clip.video.src = "body-transfer/" + clip.key + "/" + number + ".mp4";
    clip.video.defaultPlaybackRate = Number(speed.value);
    clip.video.playbackRate = Number(speed.value);
  }
  timeline.max = Math.max(...clips.map(clip => clip.duration));
  setPosition(0);
  document.querySelector("#caption").textContent = descriptions[index] ||
    "初期状態 " + number + " では、3条件のうち" + passed + "条件が公式判定で成功した。";
}

function setup() {
  for (const clip of clips) {
    const figure = document.querySelector("#clip").content.firstElementChild.cloneNode(true);
    figure.className = clip.color;
    figure.querySelector("strong").textContent = clip.title;
    clip.figure = figure;
    clip.video = figure.querySelector("video");
    clip.video.addEventListener("error", () => {
      message.textContent = "動画を読み込めません。通信状況とブラウザの MP4 再生対応をご確認ください。";
    });
    gallery.append(figure);
  }
  for (let i = 0; i < 50; i++) {
    const number = String(i).padStart(2, "0");
    picker.add(new Option(number, number));
  }
  for (const button of examples) {
    button.addEventListener("click", () => showTrial(Number(button.dataset.index)));
  }
  picker.addEventListener("change", () => showTrial(Number(picker.value)));
  play.addEventListener("click", playTogether);
  document.querySelector("#reset").addEventListener("click", () => {
    pauseAll();
    seek(0);
  });
  timeline.addEventListener("input", () => {
    pauseAll();
    seek(timeline.valueAsNumber);
  });
  speed.addEventListener("change", () => {
    for (const clip of clips) clip.video.playbackRate = Number(speed.value);
  });
  showTrial(35);
}

if (typeof trials === "undefined") {
  message.textContent = "動画と試行データの読み込み待ちです。";
  document.querySelector(".controls").hidden = true;
  document.querySelector("#examples").hidden = true;
  picker.parentElement.hidden = true;
} else {
  setup();
}
