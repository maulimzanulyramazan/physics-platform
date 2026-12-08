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
  updateHomeProgress();
}

function updateHomeProgress() {
  const scores = loadScores();
  const totalTests = PLATFORM_DATA.topics.length + 1;
  const doneCount = Object.keys(scores).length;
  const badge = document.getElementById("homeProgressBadge");
  if (badge) {
    badge.textContent = `Тапсырылған тест: ${doneCount} / ${totalTests}`;
  }
}

function renderStudentStatus() {
  const name = getStudentName();
  const input = document.getElementById("studentNameInput");
  if (input) input.value = localStorage.getItem("phys_student") || "";
  const count = Object.keys(loadScores()).length;
  const status = document.getElementById("studentStatus");
  if (status) status.textContent = `Оқушы: ${name} | Нәтижелер: ${count}`;
}

document.getElementById("saveStudentBtn").addEventListener("click", () => {
  const val = document.getElementById("studentNameInput").value.trim() || "Оқушы";
  localStorage.setItem("phys_student", val);
  renderStudentStatus();
  updateHomeProgress();
  renderMonitoring();
});

document.getElementById("mainTitle").textContent = PLATFORM_DATA.chapterTitle;
document.getElementById("subTitle").textContent = PLATFORM_DATA.chapterSubtitle;

function clearSidebarActive() {
  document.querySelectorAll(".side-btn").forEach(b => b.classList.remove("active"));
}

function stopSimIfRunning() {
  if (animId) {
    cancelAnimationFrame(animId);
    animId = null;
  }
}

function hideAllMainViews() {
  stopSimIfRunning();
  document.getElementById("overviewView").style.display = "none";
  document.getElementById("cabinetView").style.display = "none";
  document.getElementById("topicView").style.display = "none";
  document.getElementById("chapterQuizView").style.display = "none";
}

function buildTopicSidebar() {
  const list = document.getElementById("topicMenuList");
  list.innerHTML = "";
  PLATFORM_DATA.topics.forEach((t, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "side-btn";
    btn.id = `side_topic_${idx}`;
    btn.textContent = t.shortTitle;
    btn.addEventListener("click", () => {
      openTopic(idx, "theory");
      closeDrawer();
    });
    list.appendChild(btn);
  });
}

function openOverview() {
  hideAllMainViews();
  clearSidebarActive();
  document.getElementById("navOverview").classList.add("active");
  document.getElementById("overviewView").style.display = "block";
  updateHomeProgress();

  const summaries = [
    "Еркін электрондар, кедергінің температураға тәуелділігі және асқынөткізгіштік.",
    "Меншікті және қоспалық өткізгіштік, p-n ауысуы, диод пен транзистор.",
    "Электролиттік диссоциация, иондар қозғалысы, Фарадей заңдары және гальваностегия.",
    "Иондалу, соққы иондалу, өздік және өздік емес газ разрядтары.",
    "Термоэлектрондық эмиссия, вакуумдық диод және электронды-сәулелік түтікше."
  ];

  const wrap = document.getElementById("overviewTopicCards");
  wrap.innerHTML = PLATFORM_DATA.topics.map((t, idx) => `
    <div class="topic-tile">
      <div>
        <h3>${t.fullTitle}</h3>
        <p style="margin:0; font-size:13.5px; color:var(--muted);">${summaries[idx] || ""}</p>
      </div>
      <div class="tile-actions">
        <button type="button" class="sm secondary" onclick="openTopic(${idx}, 'theory')">Теория</button>
        <button type="button" class="sm secondary" onclick="openTopic(${idx}, 'lab')">Зертхана</button>
        <button type="button" class="sm" onclick="openTopic(${idx}, 'quiz')">Тест (5)</button>
      </div>
    </div>
  `).join("");
}

function openCabinet() {
  hideAllMainViews();
  clearSidebarActive();
  document.getElementById("navCabinet").classList.add("active");
  document.getElementById("cabinetView").style.display = "block";
  renderStudentStatus();
  renderMonitoring();
}

function openChapterQuiz() {
  hideAllMainViews();
  clearSidebarActive();
  document.getElementById("navChapterQuiz").classList.add("active");
  document.getElementById("chapterQuizView").style.display = "block";

  renderQuizBlock({
    questions: PLATFORM_DATA.chapterQuiz15,
    prefix: "cq",
    containerId: "chapterQuizContainer",
    buttonId: "checkChapterQuizBtn",
    resultId: "chapterQuizResult",
    scoreKey: "chapter15",
    label: "Бөлім тесті нәтижесі"
  });
}

function openTopic(idx, tabName = "theory") {
  currentTopicIndex = idx;
  currentSubTab = tabName;
  const topic = PLATFORM_DATA.topics[idx];

  hideAllMainViews();
  clearSidebarActive();
  const sideBtn = document.getElementById(`side_topic_${idx}`);
  if (sideBtn) sideBtn.classList.add("active");
  document.getElementById("topicView").style.display = "block";

  document.getElementById("topicHeading").textContent = topic.fullTitle;
  document.getElementById("theoryContent").innerHTML = topic.theory;
  document.getElementById("youtubeFrame").src = `https://www.youtube.com/embed/${topic.youtubeId}`;

  renderQuizBlock({
    questions: topic.quiz5,
    prefix: "tq",
    containerId: "topicQuizContainer",
    buttonId: "checkTopicQuizBtn",
    resultId: "topicQuizResult",
    scoreKey: topic.id,
    label: "Тақырыптық тест нәтижесі"
  });

  switchSubTab(tabName);
}

function switchSubTab(tabName) {
  currentSubTab = tabName;
  document.querySelectorAll(".subtab-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });

  ["theory", "video", "lab", "quiz"].forEach(name => {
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

document.getElementById("navOverview").addEventListener("click", () => {
  openOverview();
  closeDrawer();
});

document.getElementById("navCabinet").addEventListener("click", () => {
  openCabinet();
  closeDrawer();
});

document.getElementById("navChapterQuiz").addEventListener("click", () => {
  openChapterQuiz();
  closeDrawer();
});

document.getElementById("startChapterQuizHeroBtn").addEventListener("click", openChapterQuiz);

function renderMonitoring() {
  const scores = loadScores();
  const rows = PLATFORM_DATA.topics.map(t => `
    <tr>
      <td>${t.fullTitle}</td>
      <td>${scores[t.id] || "Әлі тапсырылмаған"}</td>
    </tr>
  `).join("");

  document.getElementById("monitoringTableWrap").innerHTML = `
    <p>Белсенді оқушы: <b>${getStudentName()}</b></p>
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
      <button type="button" class="secondary" id="resetSimBtn">Қайта бастау</button>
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
        ctx.fillStyle = labType === "semiconductors" ? "#16a34a" : "#2563eb";
        ctx.fill();
      });
      animId = requestAnimationFrame(genericLoop);
    }
    genericLoop();
  }
}

renderStudentStatus();
buildTopicSidebar();
openOverview();