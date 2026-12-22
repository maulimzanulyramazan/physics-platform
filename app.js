let currentTopicIndex = 0;
let currentSubTab = "theory";
let animId = null;
let simState = { current: 2.0, temp: 20, mass: 0, time: 0 };

const drawer = document.getElementById("sideDrawer");
const backdrop = document.getElementById("drawerBackdrop");

function openDrawer() {
  drawer.classList.add("open");
  backdrop.classList.add("open");
}

function closeDrawer() {
  drawer.classList.remove("open");
  backdrop.classList.remove("open");
}

document.getElementById("openDrawerBtn").addEventListener("click", openDrawer);
document.getElementById("closeDrawerBtn").addEventListener("click", closeDrawer);
backdrop.addEventListener("click", closeDrawer);

/* Іздеу панелі */
document.getElementById("searchToggleBtn").addEventListener("click", () => {
  const bar = document.getElementById("searchBarWrap");
  bar.style.display = bar.style.display === "none" ? "block" : "none";
});

document.getElementById("searchRunBtn").addEventListener("click", () => {
  const q = document.getElementById("searchInput").value.trim().toLowerCase();
  const box = document.getElementById("searchResultsBox");
  if (!q) {
    box.innerHTML = "";
    return;
  }
  const matches = PLATFORM_DATA.topics
    .map((t, idx) => ({ t, idx }))
    .filter(({ t }) => (t.fullTitle + " " + t.theory).toLowerCase().includes(q));

  box.innerHTML = matches.length
    ? matches.map(({ t, idx }) => `<div style="padding:4px 0;"><a href="#" onclick="openTopic(${idx}, 'theory'); return false;">${t.fullTitle}</a></div>`).join("")
    : `<span style="color:#64748b;">Сәйкес тақырып табылмады.</span>`;
});

/* Жеке кабинет */
function getStudentName() {
  return (localStorage.getItem("phys_student") || "Қонақ").trim();
}

function getStudentKey() {
  return "phys_scores_" + getStudentName();
}

function loadScores() {
  return JSON.parse(localStorage.getItem(getStudentKey()) || "{}");
}

function saveScore(key, scoreText) {
  const scores = loadScores();
  scores[key] = scoreText;
  localStorage.setItem(getStudentKey(), JSON.stringify(scores));
  renderStudentStatus();
}

function renderStudentStatus() {
  const name = getStudentName();
  const input = document.getElementById("studentNameInput");
  if (input) input.value = localStorage.getItem("phys_student") || "";
  const count = Object.keys(loadScores()).length;
  const st = document.getElementById("studentStatus");
  if (st) st.textContent = `Оқушы: ${name} | Тапсырылған тесттер: ${count}`;
}

document.getElementById("saveStudentBtn").addEventListener("click", () => {
  const val = document.getElementById("studentNameInput").value.trim() || "Оқушы";
  localStorage.setItem("phys_student", val);
  renderStudentStatus();
  renderMonitoring();
});

function stopSimIfRunning() {
  if (animId) {
    cancelAnimationFrame(animId);
    animId = null;
  }
}

function setActiveTopNav(id) {
  document.querySelectorAll(".top-nav button").forEach(b => b.classList.remove("active"));
  const el = document.getElementById(id);
  if (el) el.classList.add("active");
}

function hideAllViews() {
  stopSimIfRunning();
  document.getElementById("viewHome").style.display = "none";
  document.getElementById("viewTopic").style.display = "none";
  document.getElementById("viewTests").style.display = "none";
  document.getElementById("viewCabinet").style.display = "none";
}

function goNav(section) {
  hideAllViews();
  if (section === "home") {
    setActiveTopNav("navHome");
    document.getElementById("viewHome").style.display = "block";
    renderHomeTopics();
  } else if (section === "theory") {
    setActiveTopNav("navTheory");
    openTopic(currentTopicIndex, "theory");
  } else if (section === "lab") {
    setActiveTopNav("navLab");
    openTopic(currentTopicIndex, "lab");
  } else if (section === "practice") {
    setActiveTopNav("navPractice");
    openTopic(currentTopicIndex, "video");
  } else if (section === "tests") {
    setActiveTopNav("navTests");
    document.getElementById("viewTests").style.display = "block";
    renderQuizBlock({
      questions: PLATFORM_DATA.chapterQuiz15,
      prefix: "cq",
      containerId: "chapterQuizContainer",
      buttonId: "checkChapterQuizBtn",
      resultId: "chapterQuizResult",
      scoreKey: "chapter15",
      label: "Бөлім тесті нәтижесі"
    });
  } else if (section === "cabinet") {
    setActiveTopNav("");
    document.getElementById("viewCabinet").style.display = "block";
    renderStudentStatus();
    renderMonitoring();
  }
}

document.getElementById("brandHomeBtn").addEventListener("click", () => goNav("home"));
document.getElementById("navHome").addEventListener("click", () => goNav("home"));
document.getElementById("navTheory").addEventListener("click", () => goNav("theory"));
document.getElementById("navLab").addEventListener("click", () => goNav("lab"));
document.getElementById("navPractice").addEventListener("click", () => goNav("practice"));
document.getElementById("navTests").addEventListener("click", () => goNav("tests"));
document.getElementById("navCabinetBtn").addEventListener("click", () => goNav("cabinet"));
document.getElementById("heroStartBtn").addEventListener("click", () => openTopic(0, "theory"));

function renderHomeTopics() {
  const summaries = [
    "Еркін электрондар, кедергінің температураға тәуелділігі және асқынөткізгіштік.",
    "Меншікті және қоспалық өткізгіштік, p-n ауысуы, диод пен транзистор.",
    "Электролиттік диссоциация, иондар қозғалысы, Фарадей заңдары және гальваностегия.",
    "Иондалу, соққы иондалу, өздік және өздік емес газ разрядтары.",
    "Термоэлектрондық эмиссия, вакуумдық диод және электронды-сәулелік түтікше."
  ];

  document.getElementById("homeTopicsGrid").innerHTML = PLATFORM_DATA.topics.map((t, idx) => `
    <div class="topic-tile">
      <div>
        <h4>${t.fullTitle}</h4>
        <p style="margin:0; font-size:13.5px; color:var(--text-muted);">${summaries[idx] || ""}</p>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="btn-soft" onclick="openTopic(${idx}, 'theory')">Теория</button>
        <button type="button" class="btn-soft" onclick="openTopic(${idx}, 'lab')">Зертхана</button>
        <button type="button" class="btn-soft" onclick="openTopic(${idx}, 'quiz')">Тест (5)</button>
      </div>
    </div>
  `).join("");
}

function buildTopicPills() {
  const bar = document.getElementById("topicPillsBar");
  bar.innerHTML = PLATFORM_DATA.topics.map((t, idx) => `
    <button type="button" class="pill-btn ${idx === currentTopicIndex ? "active" : ""}" onclick="openTopic(${idx}, '${currentSubTab}')">
      ${t.shortTitle}
    </button>
  `).join("");
}
function initBenchResistanceLab() {
  const canvas = document.getElementById("benchLabCanvas");
  const listEl = document.getElementById("benchMetalList");
  const t0El = document.getElementById("benchT0");
  const t1El = document.getElementById("benchT1");
  const r0El = document.getElementById("benchR0");
  const rtEl = document.getElementById("benchRt");
  const badgeEl = document.getElementById("benchTempBadge");
  const noteEl = document.getElementById("benchFormulaNote");
  const startBtn = document.getElementById("benchStartBtn");
  const pauseBtn = document.getElementById("benchPauseBtn");
  const resetBtn = document.getElementById("benchResetBtn");
  if (!canvas || !listEl || !startBtn || !pauseBtn || !resetBtn) return;

  if (window._benchLabTimer) {
    clearInterval(window._benchLabTimer);
    window._benchLabTimer = null;
  }

  const metals = [
    { name: "Мыс", alpha: 0.0043, r0: 5.60 },
    { name: "Алюминий", alpha: 0.0039, r0: 4.80 },
    { name: "Вольфрам", alpha: 0.0045, r0: 6.40 },
    { name: "Жез", alpha: 0.0018, r0: 5.10 },
    { name: "Күміс", alpha: 0.0038, r0: 3.90 },
    { name: "Болат", alpha: 0.0060, r0: 7.20 },
    { name: "Титан", alpha: 0.0038, r0: 8.50 },
    { name: "Темір", alpha: 0.0065, r0: 6.90 },
    { name: "Платина", alpha: 0.0039, r0: 7.80 },
    { name: "Алтын", alpha: 0.0034, r0: 4.40 }
  ];

  let selectedIdx = 0;
  const t0 = 20;
  let temp = 20;
  let seconds = 0;
  let running = false;
  const ctx = canvas.getContext("2d");

  function currentR() {
    const m = metals[selectedIdx];
    return m.r0 * (1 + m.alpha * (temp - t0));
  }

  function renderMetalList() {
    listEl.innerHTML = "";
    metals.forEach((m, i) => {
      const row = document.createElement("label");
      row.className = "bench-metal-item" + (i === selectedIdx ? " active" : "");
      row.innerHTML = `<input type="radio" name="benchMetal" ${i === selectedIdx ? "checked" : ""}><span>${m.name}</span>`;
      row.addEventListener("change", () => {
        selectedIdx = i;
        renderMetalList();
        draw();
      });
      listEl.appendChild(row);
    });
  }

  function draw() {
    const m = metals[selectedIdx];
    const rt = currentR();

    t0El.textContent = `${t0} °C`;
    t1El.textContent = `${Math.round(temp)} °C`;
    r0El.textContent = `${m.r0.toFixed(2)} Ом`;
    rtEl.textContent = `${rt.toFixed(2)} Ом`;
    badgeEl.textContent = `${Math.round(temp)} °C • ${seconds} с`;
    noteEl.textContent = `${m.name}: α = ${m.alpha.toFixed(4)} К⁻¹ | R = R₀(1 + α(t − t₀)) = ${rt.toFixed(2)} Ом`;

    const w = canvas.width;
    const h = canvas.height;
    const deskY = 305;
    ctx.clearRect(0, 0, w, h);

    // Зертхана фоны мен үстел
    const bg = ctx.createLinearGradient(0, 0, 0, deskY);
    bg.addColorStop(0, "#dbeafe");
    bg.addColorStop(1, "#f8fafc");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, deskY);

    ctx.fillStyle = "#cbd5e1";
    for (let x = 70; x < w - 60; x += 210) {
      ctx.fillRect(x, 26, 150, 52);
    }

    ctx.fillStyle = "#5f6858";
    ctx.fillRect(0, deskY, w, h - deskY);
    ctx.fillStyle = "#475042";
    ctx.fillRect(0, deskY, w, 6);

    // Мультиметр (Fluke стилі)
    ctx.fillStyle = "#f59e0b";
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(36, 42, 182, 326, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.roundRect(56, 68, 142, 78, 8);
    ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 36px monospace";
    ctx.fillText(rt.toFixed(2), 72, 120);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText("Ω", 174, 120);

    // Дөңгелек қосқыш
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(127, 214, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(123, 176, 8, 32);

    // Қызыл және қара ұялар
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(86, 332, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(168, 332, 10, 0, Math.PI * 2);
    ctx.fill();

    // Тіреу мен стакан
    const bx = 340, by = 148, bw = 152, bh = 178;
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bx + 12, by + bh);
    ctx.lineTo(bx - 16, deskY + 46);
    ctx.moveTo(bx + bw - 12, by + bh);
    ctx.lineTo(bx + bw + 16, deskY + 46);
    ctx.stroke();

    // Спирт шамы / жалын
    ctx.fillStyle = "#b45309";
    ctx.beginPath();
    ctx.ellipse(bx + bw / 2, deskY + 34, 58, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    if (running || temp > t0) {
      const fh = running ? 34 : 18;
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.moveTo(bx + bw / 2 - 14, deskY + 24);
      ctx.quadraticCurveTo(bx + bw / 2, deskY + 24 - fh, bx + bw / 2 + 14, deskY + 24);
      ctx.fill();
    }

    // Су мен колба
    const waterRatio = Math.min(1, 0.58 + (temp - t0) * 0.0012);
    const waterH = bh * waterRatio;
    ctx.fillStyle = "rgba(56, 189, 248, 0.34)";
    ctx.fillRect(bx + 4, by + bh - waterH, bw - 8, waterH - 3);

    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);

    // Іштегі катушка (металл үлгісі)
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 3;
    for (let y = by + 76; y < by + bh - 16; y += 12) {
      ctx.beginPath();
      ctx.moveTo(bx + 44, y);
      ctx.lineTo(bx + bw - 44, y);
      ctx.stroke();
    }

    // Сымдар
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(86, 342);
    ctx.bezierCurveTo(86, 425, bx + 44, 425, bx + 44, by + 76);
    ctx.stroke();

    ctx.strokeStyle = "#0f172a";
    ctx.beginPath();
    ctx.moveTo(168, 342);
    ctx.bezierCurveTo(168, 438, bx + bw - 44, 438, bx + bw - 44, by + 76);
    ctx.stroke();

    // Термометр
    const tx = 582, ty = 54, tw = 42, th = 278;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, th, 10);
    ctx.fill();
    ctx.stroke();

    const ratio = Math.max(0, Math.min(1, (temp + 20) / 140));
    const fillH = ratio * (th - 36);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(tx + 14, ty + th - 26 - fillH, 14, fillH);
    ctx.beginPath();
    ctx.arc(tx + tw / 2, ty + th - 12, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#334155";
    ctx.font = "11px sans-serif";
    [100, 80, 60, 40, 20, 0].forEach((deg) => {
      const r = (deg + 20) / 140;
      const ly = ty + th - 26 - r * (th - 36);
      ctx.beginPath();
      ctx.moveTo(tx + tw, ly);
      ctx.lineTo(tx + tw + 10, ly);
      ctx.stroke();
      ctx.fillText(`${deg}°`, tx + tw + 14, ly + 4);
    });

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 17px sans-serif";
    ctx.fillText(`+${Math.round(temp)} °C`, tx - 8, deskY + 64);

    // Секундомер
    const sx = 795, sy = 315, sr = 64;
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI) / 6 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(ang) * (sr - 10), sy + Math.sin(ang) * (sr - 10));
      ctx.lineTo(sx + Math.cos(ang) * (sr - 3), sy + Math.sin(ang) * (sr - 3));
      ctx.stroke();
    }

    const handAng = ((seconds % 60) / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(handAng) * (sr - 16), sy + Math.sin(handAng) * (sr - 16));
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 16px monospace";
    ctx.fillText(`${seconds} с`, sx - 20, sy + 28);
  }

  startBtn.onclick = () => {
    if (running) return;
    running = true;
    window._benchLabTimer = setInterval(() => {
      seconds += 1;
      if (temp < 100) temp += 1.2;
      draw();
    }, 250);
  };

  pauseBtn.onclick = () => {
    running = false;
    if (window._benchLabTimer) {
      clearInterval(window._benchLabTimer);
      window._benchLabTimer = null;
    }
    draw();
  };

  resetBtn.onclick = () => {
    running = false;
    if (window._benchLabTimer) {
      clearInterval(window._benchLabTimer);
      window._benchLabTimer = null;
    }
    temp = t0;
    seconds = 0;
    draw();
  };

  renderMetalList();
  draw();
}
function openTopic(idx, tabName = "theory") {
  currentTopicIndex = idx;
  currentSubTab = tabName;
  const topic = PLATFORM_DATA.topics[idx];

  hideAllViews();
  document.getElementById("viewTopic").style.display = "block";
  buildTopicPills();

  document.getElementById("topicHeading").textContent = topic.fullTitle;
  document.getElementById("labHeading").textContent = "Виртуалды зертхана — " + topic.shortTitle;
  document.getElementById("theoryContent").innerHTML = topic.theory;
  initBenchResistanceLab();
  document.getElementById("youtubeFrame").src = `https://www.youtube.com/embed/${topic.youtubeId}`;

  renderQuizBlock({
    questions: topic.quiz10,
    prefix: "tq",
    containerId: "topicQuizContainer",
    buttonId: "checkTopicQuizBtn",
    resultId: "topicQuizResult",
    scoreKey: topic.id,
    label: "Тақырыптық тест нәтижесі"
  });

  switchSubTab(tabName);
}
function initMetalTempLab() {
  const canvas = document.getElementById("metalLabCanvas");
  const select = document.getElementById("metalSelect");
  const tempInput = document.getElementById("metalTempInput");
  const tempVal = document.getElementById("metalTempVal");
  const r0Input = document.getElementById("metalR0Input");
  const result = document.getElementById("metalLabResult");
  if (!canvas || !select || !tempInput || !r0Input || !result) return;

  const ctx = canvas.getContext("2d");

  function draw() {
    const alpha = Number(select.value);
    const metalName = select.options[select.selectedIndex].dataset.name;
    const t = Number(tempInput.value);
    const R0 = Math.max(1, Number(r0Input.value) || 10);
    const R = R0 * (1 + alpha * t);

    tempVal.textContent = `${t} °C`;
    result.textContent = `${metalName}: R(0°C) = ${R0.toFixed(2)} Ом → R(${t}°C) = ${R.toFixed(2)} Ом (ΔR = ${(R - R0).toFixed(2)} Ом)`;

    const w = canvas.width;
    const h = canvas.height;
    const padL = 56, padR = 24, padT = 24, padB = 42;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const maxT = 500;
    const maxR = R0 * (1 + 0.0045 * maxT);

    ctx.clearRect(0, 0, w, h);

    // Осьтер
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, h - padB);
    ctx.lineTo(w - padR, h - padB);
    ctx.stroke();

    // R(t) түзуі
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let xTemp = 0; xTemp <= maxT; xTemp += 10) {
      const rVal = R0 * (1 + alpha * xTemp);
      const px = padL + (xTemp / maxT) * plotW;
      const py = h - padB - (rVal / maxR) * plotH;
      if (xTemp === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Ағымдағы нүкте
    const curX = padL + (t / maxT) * plotW;
    const curY = h - padB - (R / maxR) * plotH;
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(curX, curY, 6, 0, Math.PI * 2);
    ctx.fill();

    // Қолтаңбалар
    ctx.fillStyle = "#0f172a";
    ctx.font = "12px sans-serif";
    ctx.fillText("R (Ом)", 10, padT + 6);
    ctx.fillText("t (°C)", w - padR - 22, h - 10);
    ctx.fillText("0", padL - 10, h - padB + 16);
    ctx.fillText("500°C", padL + plotW - 28, h - padB + 16);
  }

  [select, tempInput, r0Input].forEach((el) => el.addEventListener("input", draw));
  draw();
}

function switchSubTab(tabName) {
  currentSubTab = tabName;
  if (tabName === "theory") setActiveTopNav("navTheory");
  if (tabName === "lab") setActiveTopNav("navLab");
  if (tabName === "video") setActiveTopNav("navPractice");

  document.querySelectorAll(".subtab-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });

  ["theory", "lab", "video", "quiz"].forEach(name => {
    document.getElementById(`tab-${name}`).style.display = name === tabName ? "block" : "none";
  });

  if (tabName === "lab") {
    startSimulation(PLATFORM_DATA.topics[currentTopicIndex].labType);
  } else {
    stopSimIfRunning();
  }
}

document.querySelectorAll(".subtab-btn").forEach(btn => {
  btn.addEventListener("click", () => switchSubTab(btn.dataset.tab));
});

function renderMonitoring() {
  const scores = loadScores();
  const rows = PLATFORM_DATA.topics.map(t => `
    <tr>
      <td>${t.fullTitle}</td>
      <td>${scores[t.id] || "Әлі тапсырылмаған"}</td>
    </tr>
  `).join("");

  document.getElementById("monitoringTableWrap").innerHTML = `
    <table>
      <thead><tr><th>Бөлім / Тақырып</th><th>Нәтиже</th></tr></thead>
      <tbody>
        ${rows}
        <tr>
          <td><b>Бөлім бойынша қорытынды тест (15 сұрақ)</b></td>
          <td><b>${scores["chapter15"] || "Әлі тапсырылмаған"}</b></td>
        </tr>
      </tbody>
    </table>
  `;
}

function renderQuizBlock({ questions, prefix, containerId, buttonId, resultId, scoreKey, label }) {
  const container = document.getElementById(containerId);
  const resBox = document.getElementById(resultId);
  const scores = loadScores();

  resBox.innerHTML = scores[scoreKey]
    ? `<div class="result-box">Соңғы сақталған нәтиже: ${scores[scoreKey]}</div>`
    : "";

  container.innerHTML = questions.map((item, qIdx) => `
    <div class="quiz-q" id="${prefix}_box_${qIdx}">
      <p class="q-title">${qIdx + 1}. ${item.q}</p>
      ${item.options.map((opt, oIdx) => `
        <label class="option-label" id="${prefix}_opt_${qIdx}_${oIdx}">
          <input type="radio" name="${prefix}_${qIdx}" value="${oIdx}" /> ${opt}
        </label>
      `).join("")}
      <div class="feedback-note" id="${prefix}_fb_${qIdx}"></div>
    </div>
  `).join("");

  document.getElementById(buttonId).onclick = () => {
    let correct = 0;

    questions.forEach((item, qIdx) => {
      const box = document.getElementById(`${prefix}_box_${qIdx}`);
      const fb = document.getElementById(`${prefix}_fb_${qIdx}`);
      const chosen = document.querySelector(`input[name="${prefix}_${qIdx}"]:checked`);

      box.classList.remove("q-correct", "q-wrong");
      item.options.forEach((_, oIdx) => {
        document.getElementById(`${prefix}_opt_${qIdx}_${oIdx}`).classList.remove("opt-right", "opt-wrong");
      });

      document.getElementById(`${prefix}_opt_${qIdx}_${item.answer}`).classList.add("opt-right");

      if (chosen && parseInt(chosen.value, 10) === item.answer) {
        correct++;
        box.classList.add("q-correct");
        fb.style.color = "#15803d";
        fb.textContent = "✅ Дұрыс!";
      } else {
        box.classList.add("q-wrong");
        if (chosen) {
          const wrongIdx = parseInt(chosen.value, 10);
          document.getElementById(`${prefix}_opt_${qIdx}_${wrongIdx}`).classList.add("opt-wrong");
          fb.style.color = "#b91c1c";
          fb.textContent = `❌ Қате. Дұрыс жауап: ${item.options[item.answer]}`;
        } else {
          fb.style.color = "#b91c1c";
          fb.textContent = `⚠️ Жауап белгіленбеді. Дұрыс жауап: ${item.options[item.answer]}`;
        }
      }
    });

    const text = `${correct} / ${questions.length} дұрыс (${Math.round((correct / questions.length) * 100)}%)`;
    saveScore(scoreKey, text);
    resBox.innerHTML = `<div class="result-box">${label}: ${text}</div>`;
  };
}

function startSimulation(labType) {
  stopSimIfRunning();
  const canvas = document.getElementById("simCanvas");
  const ctx = canvas.getContext("2d");
  const controls = document.getElementById("simControls");

  simState.mass = 0;
  simState.time = 0;

  if (labType === "electrolysis") {
    controls.innerHTML = `
      <label>Ток күші (I): <b id="lblI">${simState.current}</b> А
        <input type="range" id="rngI" min="0" max="5" step="0.5" value="${simState.current}" />
      </label>
      <span id="lblStats">Уақыт: 0.0 с | Катодтағы мыс: 0.00 мг</span>
      <button type="button" class="btn-soft" id="resetSimBtn">Қайта бастау</button>
    `;
    document.getElementById("rngI").oninput = (e) => {
      simState.current = parseFloat(e.target.value);
      document.getElementById("lblI").textContent = simState.current.toFixed(1);
    };
    document.getElementById("resetSimBtn").onclick = () => {
      simState.mass = 0;
      simState.time = 0;
    };

    const ions = Array.from({ length: 30 }, (_, i) => ({
      x: 160 + Math.random() * 580,
      y: 60 + Math.random() * 170,
      pos: i % 2 === 0
    }));

    function loop() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(80, 45, 740, 200);

      if (simState.current > 0) {
        simState.time += 0.02;
        simState.mass += 0.329 * simState.current * 0.02;
        const st = document.getElementById("lblStats");
        if (st) st.textContent = `Уақыт: ${simState.time.toFixed(1)} с | Катодтағы мыс: ${simState.mass.toFixed(2)} мг`;
      }

      const layer = Math.min(24, simState.mass * 0.3);
      ctx.fillStyle = "#475569";
      ctx.fillRect(110, 30, 26, 215);
      ctx.fillStyle = "#d97706";
      ctx.fillRect(136, 50, layer, 195);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText("Катод (-)", 95, 20);

      ctx.fillStyle = "#b45309";
      ctx.fillRect(760, 30, 26, 215);
      ctx.fillText("Анод (+)", 745, 20);

      ions.forEach(ion => {
        const speed = simState.current * 1.1;
        if (ion.pos) {
          ion.x -= speed;
          if (ion.x < 140 + layer) ion.x = 740;
          ctx.fillStyle = "#ef4444";
        } else {
          ion.x += speed;
          if (ion.x > 745) ion.x = 150;
          ctx.fillStyle = "#2563eb";
        }
        ion.y += (Math.random() - 0.5) * 1.5;
        ion.y = Math.max(60, Math.min(230, ion.y));
        ctx.beginPath();
        ctx.arc(ion.x, ion.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText(ion.pos ? "+" : "-", ion.x - 3, ion.y + 4);
      });

      animId = requestAnimationFrame(loop);
    }
    loop();
  } else {
    controls.innerHTML = `
      <label>Кернеу / Қарқын: <b id="lblI">${simState.current}</b>
        <input type="range" id="rngI" min="0" max="5" step="0.5" value="${simState.current}" />
      </label>
      <label>Температура: <b id="lblT">${simState.temp}</b> °C
        <input type="range" id="rngT" min="0" max="100" step="10" value="${simState.temp}" />
      </label>
    `;
    document.getElementById("rngI").oninput = (e) => {
      simState.current = parseFloat(e.target.value);
      document.getElementById("lblI").textContent = simState.current.toFixed(1);
    };
    document.getElementById("rngT").oninput = (e) => {
      simState.temp = parseInt(e.target.value, 10);
      document.getElementById("lblT").textContent = simState.temp;
    };

    const particles = Array.from({ length: 35 }, () => ({
      x: 100 + Math.random() * 700,
      y: 50 + Math.random() * 180
    }));
    function fixRootImagePaths(root) {
      root.querySelectorAll("img").forEach((img) => {
        const src = img.getAttribute("src") || "";
        if (src.startsWith("./assets/")) img.setAttribute("src", src.replace("./assets/", ""));
        if (src.startsWith("assets/")) img.setAttribute("src", src.replace("assets/", ""));
      });
    }
    function genericLoop() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#eff6ff";
      ctx.fillRect(60, 35, 780, 210);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText(`Орта симуляциясы (${labType}): зарядтар қозғалысы`, 80, 22);

      particles.forEach(p => {
        p.x += simState.current * 1.4;
        p.y += (Math.random() - 0.5) * (1 + simState.temp * 0.05);
        if (p.x > 820) p.x = 80;
        if (p.y < 45) p.y = 45;
        if (p.y > 235) p.y = 235;

        ctx.beginPath();
        ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = labType === "semiconductors" ? "#16a34a" : "#2c6cb0";
        ctx.fill();
      });
      animId = requestAnimationFrame(genericLoop);
    }
    genericLoop();
  }
}

goNav("home");
