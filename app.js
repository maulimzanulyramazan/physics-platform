let currentTopicIndex = 0;
let animId = null;
let simState = { current: 2.0, temp: 20, mass: 0, time: 0 };

function getStudentKey() {
  const name = (localStorage.getItem("phys_student") || "Қонақ").trim();
  return "phys_scores_" + name;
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
  const name = localStorage.getItem("phys_student") || "Қонақ";
  document.getElementById("studentNameInput").value = localStorage.getItem("phys_student") || "";
  const scores = loadScores();
  const count = Object.keys(scores).length;
  document.getElementById("studentStatus").textContent = `Оқушы: ${name} | Тапсырылған тест: ${count}`;
}

document.getElementById("saveStudentBtn").addEventListener("click", () => {
  const val = document.getElementById("studentNameInput").value.trim() || "Оқушы";
  localStorage.setItem("phys_student", val);
  renderStudentStatus();
  renderCurrentView();
});

document.getElementById("mainTitle").textContent = PLATFORM_DATA.chapterTitle;
document.getElementById("subTitle").textContent = PLATFORM_DATA.chapterSubtitle;

const navBar = document.getElementById("navBar");

function buildNav() {
  navBar.innerHTML = "";
  PLATFORM_DATA.topics.forEach((t, idx) => {
    const btn = document.createElement("button");
    btn.className = "nav-btn" + (idx === currentTopicIndex ? " active" : "");
    btn.textContent = t.shortTitle;
    btn.onclick = () => {
      currentTopicIndex = idx;
      showTopicView();
    };
    navBar.appendChild(btn);
  });

  const chapBtn = document.createElement("button");
  chapBtn.className = "nav-btn";
  chapBtn.id = "chapterQuizNavBtn";
  chapBtn.textContent = "Бөлім тесті (15 сұрақ)";
  chapBtn.onclick = showChapterQuizView;
  navBar.appendChild(chapBtn);
}

function showTopicView() {
  document.getElementById("topicView").style.display = "block";
  document.getElementById("chapterQuizView").style.display = "none";
  buildNav();
  renderTopic(PLATFORM_DATA.topics[currentTopicIndex]);
}

function showChapterQuizView() {
  document.getElementById("topicView").style.display = "none";
  document.getElementById("chapterQuizView").style.display = "block";
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  document.getElementById("chapterQuizNavBtn").classList.add("active");
  renderChapterQuiz();
}

function renderTopic(topic) {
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

  startSimulation(topic.labType);
}

function renderChapterQuiz() {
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

// Тест құрастыру және әр сұрақтың дұрыс/қатесін талдау функциясы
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

      // Алдыңғы белгілерді тазалау
      box.classList.remove("q-correct", "q-wrong");
      item.options.forEach((_, oIdx) => {
        document.getElementById(`${prefix}_opt_${qIdx}_${oIdx}`).classList.remove("opt-right", "opt-wrong");
      });

      const rightLabel = document.getElementById(`${prefix}_opt_${qIdx}_${item.answer}`);
      rightLabel.classList.add("opt-right");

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

// 2D Виртуалды зертхана
function startSimulation(labType) {
  if (animId) cancelAnimationFrame(animId);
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
      <button class="secondary" id="resetSimBtn">Қайта бастау</button>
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
        document.getElementById("lblStats").textContent =
          `Уақыт: ${simState.time.toFixed(1)} с | Катодтағы мыс: ${simState.mass.toFixed(2)} мг`;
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

function renderCurrentView() {
  if (document.getElementById("chapterQuizView").style.display === "block") {
    renderChapterQuiz();
  } else {
    renderTopic(PLATFORM_DATA.topics[currentTopicIndex]);
  }
}

renderStudentStatus();
showTopicView();