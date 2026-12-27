/* Phuong Lan English Practice
   Client-side PDF text extraction. No server/API is used.
*/
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const state = {
    title: "English Practice Test",
    minutes: 50,
    questions: [],
    passage: "Upload a PDF or load the sample test to begin. After importing, review the extracted questions in the Question editor.",
    parts: ["Part 1"],
    answers: {},
    bookmarks: new Set(),
    submitted: false,
    showKey: true,
    shuffle: false,
    remaining: 3000,
    timerId: null,
    currentPart: "Part 1"
  };

  const sample = {
    title: "World Book and Copyright Day",
    minutes: 50,
    passage: "Celebrate World Book and Copyright Day with Us!\n\nEvery year on 23 April, people around the world celebrate World Book and Copyright Day, an event (1) _____ UNESCO first organised in 1995 to promote reading, publishing and copyright. The date is symbolic for world literature because several great writers, including William Shakespeare and Miguel de Cervantes, died on 23 April 1616.\n\nTo join the celebration, our school library will hold a book fair on 23 April 2027. Two local writers will (2) _____ a talk about their latest novels, and all activities are free of (3) _____. Visitors can also enjoy an exhibition of short stories and poems (4) _____ by our own students.\n\nTeachers, parents and book (5) _____ are all welcome. If you would like to join our 30-day reading challenge, please (6) _____ at the library before 20 April.",
    questions: [
      {id:1,part:"Part 1",prompt:"(1) _____",options:{A:"who",B:"which",C:"whom",D:"whose"},correct:"B",explanation:"Which refers to the event."},
      {id:2,part:"Part 1",prompt:"(2) _____",options:{A:"give",B:"do",C:"make",D:"take"},correct:"A",explanation:"The collocation is give a talk."},
      {id:3,part:"Part 1",prompt:"(3) _____",options:{A:"price",B:"cost",C:"charge",D:"fee"},correct:"C",explanation:"Free of charge is the correct expression."},
      {id:4,part:"Part 1",prompt:"(4) _____",options:{A:"write",B:"wrote",C:"writing",D:"written"},correct:"D",explanation:"Written by our students is a reduced passive relative clause."},
      {id:5,part:"Part 1",prompt:"(5) _____",options:{A:"lovers",B:"likes",C:"fans",D:"friends"},correct:"A",explanation:"Book lovers is the natural collocation."},
      {id:6,part:"Part 1",prompt:"(6) _____",options:{A:"apply",B:"register",C:"attend",D:"join"},correct:"B",explanation:"Register at the library means sign up."}
    ]
  };

  function setStatus(message, error=false) {
    $("importStatus").textContent = message;
    $("importStatus").style.color = error ? "#b33c3c" : "#287a52";
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }

  function normalizeText(text) {
    return text.replace(/\u00a0/g," ").replace(/[ \t]+/g," ").replace(/\r/g,"\n")
      .replace(/([A-D])\s*[.)]\s*/g,"\n$1. ")
      .replace(/\n{3,}/g,"\n\n").trim();
  }

  function parsePdfText(raw) {
    const text = normalizeText(raw);
    // Detect question starts, e.g. "Question 1.", "1.", "1)".
    const starts = [...text.matchAll(/(?:Question\s*)?(\d{1,3})\s*[.)]\s+/gi)];
    const parsed = [];
    for (let i=0; i<starts.length; i++) {
      const start = starts[i].index;
      const end = i+1<starts.length ? starts[i+1].index : text.length;
      const chunk = text.slice(start,end).trim();
      const num = Number(starts[i][1]);
      if (!Number.isInteger(num) || num<1 || num>200) continue;
      const optionMatches = [...chunk.matchAll(/(?:^|\n)\s*([ABCD])\s*[.)]\s*/g)];
      if (optionMatches.length < 2) continue;
      const promptStart = chunk.search(/(?:^|\n)\s*A\s*[.)]\s*/);
      const prompt = (promptStart>=0 ? chunk.slice(0,promptStart) : chunk).replace(/^(?:Question\s*)?\d{1,3}\s*[.)]\s*/i,"").trim();
      const options = {};
      optionMatches.forEach((m,j) => {
        const valueStart = m.index + m[0].length;
        const valueEnd = j+1<optionMatches.length ? optionMatches[j+1].index : chunk.length;
        options[m[1]] = chunk.slice(valueStart,valueEnd).trim().replace(/\s+/g," ");
      });
      if (["A","B","C","D"].every(k => options[k] !== undefined)) {
        parsed.push({id:num,part:"Part 1",prompt:prompt || `Question ${num}`,options,correct:"",explanation:""});
      }
    }
    // Avoid duplicate question numbers and retain first complete match.
    const seen = new Set();
    return parsed.filter(q => !seen.has(q.id) && seen.add(q.id));
  }

  async function readPdf(file) {
    if (!window.pdfjsLib) throw new Error("PDF reader library could not load. Check your internet connection and refresh.");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const buffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({data:buffer}).promise;
    let all = [];
    for (let p=1; p<=pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      let line = "";
      let lastY = null;
      for (const item of content.items) {
        if (!item.str) continue;
        const y = item.transform ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y-lastY)>4) line += "\n";
        line += item.str + " ";
        lastY = y;
      }
      all.push(line);
    }
    return all.join("\n\n");
  }

  $("pdfInput").addEventListener("change", async e => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setStatus("Please choose a PDF file.", true); return;
    }
    setStatus("Reading PDF in your browser...");
    try {
      const raw = await readPdf(file);
      const found = parsePdfText(raw);
      state.title = file.name.replace(/\.pdf$/i,"");
      state.passage = raw;
      state.questions = found;
      state.answers = {};
      state.bookmarks.clear();
      state.submitted = false;
      $("testTitle").textContent = state.title;
      $("editTitle").value = state.title;
      $("passageText").textContent = raw;
      $("sourceNote").textContent = `Imported from ${file.name}`;
      $("setupPanel").hidden = false;
      $("editorPanel").hidden = false;
      $("examLayout").hidden = false;
      renderEditor(); renderExam(); updateNav();
      if (found.length) setStatus(`Found ${found.length} question(s). Please review and add the answer key.`);
      else setStatus("Text extracted, but no A–D questions were recognised. Add questions manually or check the PDF layout.", true);
    } catch (err) {
      setStatus(err.message || "Could not read this PDF.", true);
    }
    e.target.value = "";
  });

  function renderEditor() {
    $("editTitle").value = state.title;
    $("editMinutes").value = state.minutes;
    $("questionEditor").innerHTML = "";
    state.questions.forEach((q,index) => {
      const card = document.createElement("div");
      card.className = "editor-question";
      card.innerHTML = `
        <div class="editor-question-head"><span>Question ${index+1} · ${escapeHtml(q.part||"Part 1")}</span><button class="delete-btn" data-delete="${index}">Delete</button></div>
        <label class="field-label">Question prompt</label>
        <textarea data-field="prompt" data-index="${index}">${escapeHtml(q.prompt)}</textarea>
        <div class="option-grid">
          ${["A","B","C","D"].map(k=>`<div><label class="field-label">Option ${k}</label><input type="text" data-option="${k}" data-index="${index}" value="${escapeHtml(q.options[k]||"")}"></div>`).join("")}
        </div>
        <div class="answer-row">
          <div><label class="field-label">Correct answer</label><select data-correct="${index}"><option value="">Select answer</option>${["A","B","C","D"].map(k=>`<option value="${k}" ${q.correct===k?"selected":""}>${k}</option>`).join("")}</select></div>
          <div><label class="field-label">Part</label><input type="text" data-part="${index}" value="${escapeHtml(q.part||"Part 1")}"></div>
        </div>
        <label class="field-label">Explanation (optional)</label>
        <textarea data-explanation="${index}" placeholder="Enter an explanation for students">${escapeHtml(q.explanation||"")}</textarea>`;
      $("questionEditor").appendChild(card);
    });
  }

  $("questionEditor").addEventListener("input", e => {
    const i = Number(e.target.dataset.index);
    if (!Number.isInteger(i) || !state.questions[i]) return;
    if (e.target.dataset.field) state.questions[i].prompt = e.target.value;
    if (e.target.dataset.option) state.questions[i].options[e.target.dataset.option] = e.target.value;
  });
  $("questionEditor").addEventListener("change", e => {
    if (e.target.dataset.correct !== undefined) state.questions[Number(e.target.dataset.correct)].correct = e.target.value;
    if (e.target.dataset.part !== undefined) state.questions[Number(e.target.dataset.part)].part = e.target.value || "Part 1";
    if (e.target.dataset.explanation !== undefined) state.questions[Number(e.target.dataset.explanation)].explanation = e.target.value;
    renderExam(); updateNav();
  });
  $("questionEditor").addEventListener("click", e => {
    if (e.target.dataset.delete !== undefined) {
      state.questions.splice(Number(e.target.dataset.delete),1);
      renderEditor(); renderExam(); updateNav();
    }
  });

  $("addQuestionBtn").addEventListener("click", () => {
    const id = state.questions.length ? Math.max(...state.questions.map(q=>q.id))+1 : 1;
    state.questions.push({id,part:"Part 1",prompt:"New question",options:{A:"",B:"",C:"",D:""},correct:"",explanation:""});
    renderEditor(); renderExam(); updateNav();
  });

  function getParts() {
    return [...new Set(state.questions.map(q=>q.part||"Part 1"))];
  }

  function renderExam() {
    $("partTitle").textContent = state.currentPart || getParts()[0] || "Part 1";
    const current = state.questions.filter(q => (q.part||"Part 1") === state.currentPart);
    $("questionList").innerHTML = "";
    current.forEach(q => {
      const card = document.createElement("section");
      card.className = "question-card";
      if (state.bookmarks.has(q.id)) card.classList.add("bookmarked");
      const selected = state.answers[q.id] || "";
      const correct = q.correct && selected === q.correct;
      if (state.submitted) card.classList.add(correct ? "correct" : "incorrect");
      card.innerHTML = `
        <button class="bookmark ${state.bookmarks.has(q.id)?"marked":""}" data-bookmark="${q.id}" title="Bookmark question">▮</button>
        <h3>Question ${q.id}</h3>
        <div class="question-prompt">${escapeHtml(q.prompt)}</div>
        <div>${["A","B","C","D"].map(k=>`<label class="option"><input type="radio" name="q${q.id}" value="${k}" ${selected===k?"checked":""} ${state.submitted?"disabled":""}><b>${k}.</b> <span>${escapeHtml(q.options[k]||"")}</span></label>`).join("")}</div>
        ${state.submitted && state.showKey ? `<div class="feedback">${q.correct ? `Correct answer: ${q.correct}. ${escapeHtml(q.explanation||"")}` : "No answer key supplied for this question."}</div>` : ""}`;
      $("questionList").appendChild(card);
    });
    $("questionList").querySelectorAll('input[type="radio"]').forEach(input => input.addEventListener("change", e => {
      const id = Number(e.target.name.slice(1));
      state.answers[id] = e.target.value;
      updateProgress();
    }));
    $("questionList").querySelectorAll("[data-bookmark]").forEach(btn => btn.addEventListener("click", () => {
      const id = Number(btn.dataset.bookmark);
      state.bookmarks.has(id) ? state.bookmarks.delete(id) : state.bookmarks.add(id);
      renderExam();
    }));
    updateProgress();
  }

  function updateProgress() {
    const answered = Object.keys(state.answers).length;
    $("progress").textContent = `${answered} / ${state.questions.length} answered`;
  }

  function updateNav() {
    const parts = getParts();
    if (!parts.includes(state.currentPart)) state.currentPart = parts[0] || "Part 1";
    $("partNav").innerHTML = "";
    parts.forEach(part => {
      const btn = document.createElement("button");
      btn.className = `part-chip ${part===state.currentPart?"active":""}`;
      btn.textContent = part;
      btn.addEventListener("click", () => { state.currentPart=part; renderExam(); updateNav(); });
      $("partNav").appendChild(btn);
    });
    renderExam();
  }

  function loadTest(data) {
    state.title = data.title || "English Practice Test";
    state.minutes = Number(data.minutes)||50;
    state.questions = (data.questions||[]).map((q,i)=>({
      id:Number(q.id)||i+1, part:q.part||"Part 1", prompt:q.prompt||"",
      options:{A:q.options?.A||"",B:q.options?.B||"",C:q.options?.C||"",D:q.options?.D||""},
      correct:q.correct||"", explanation:q.explanation||""
    }));
    state.passage = data.passage || "";
    state.answers = {}; state.bookmarks.clear(); state.submitted=false;
    state.currentPart = getParts()[0] || "Part 1";
    $("testTitle").textContent = state.title;
    $("passageText").textContent = state.passage;
    $("editTitle").value = state.title;
    $("sourceNote").textContent = "";
    $("editorPanel").hidden = false;
    $("examLayout").hidden = false;
    renderEditor(); updateNav(); startTimer();
  }

  $("sampleBtn").addEventListener("click", () => loadTest(sample));
  $("saveTestBtn").addEventListener("click", () => {
    state.title = $("editTitle").value.trim() || "English Practice Test";
    state.minutes = Math.max(1,Number($("editMinutes").value)||50);
    $("testTitle").textContent = state.title;
    localStorage.setItem("phuongLanTest", JSON.stringify({
      title:state.title,minutes:state.minutes,passage:state.passage,questions:state.questions
    }));
    setStatus("Test saved in this browser.");
    startTimer();
  });
  $("exportBtn").addEventListener("click", () => {
    const data = {title:$("editTitle").value,minutes:Number($("editMinutes").value)||50,passage:state.passage,questions:state.questions};
    const blob = new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const a = document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="english-test.json"; a.click(); URL.revokeObjectURL(a.href);
  });
  $("jsonInput").addEventListener("change", async e => {
    const f=e.target.files[0]; if(!f)return;
    try { loadTest(JSON.parse(await f.text())); setStatus("Test JSON imported."); }
    catch(err){setStatus("Invalid JSON file.",true);}
    e.target.value="";
  });

  function startTimer() {
    clearInterval(state.timerId);
    state.remaining = state.minutes*60;
    renderTimer();
    state.timerId = setInterval(() => {
      if (state.remaining>0) state.remaining--;
      renderTimer();
      if (state.remaining===0) submitTest();
    },1000);
  }
  function renderTimer() {
    const m=Math.floor(state.remaining/60),s=state.remaining%60;
    $("timer").innerHTML = `⏱ <span>${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}</span>`;
  }

  function submitTest() {
    if (state.submitted) return;
    state.submitted=true; clearInterval(state.timerId);
    const graded=state.questions.filter(q=>q.correct);
    const right=graded.filter(q=>state.answers[q.id]===q.correct).length;
    const percent=graded.length ? Math.round(right/graded.length*100) : 0;
    $("resultScore").textContent = graded.length ? `${percent}%` : "Not graded";
    $("resultText").textContent = graded.length ? `${right} correct out of ${graded.length} questions with an answer key.` : "No answer key has been entered. Please add the correct answers in Question editor.";
    $("resultDetails").textContent = `${Object.keys(state.answers).length} question(s) answered · ${state.questions.length} question(s) in total.`;
    renderExam();
    $("resultDialog").showModal();
  }
  $("submitBtn").addEventListener("click", () => {
    if (!state.questions.length) { alert("Please load a sample test or upload a PDF first."); return; }
    if (!confirm("Submit your answers and see the result?")) return;
    submitTest();
  });
  $("closeResult").addEventListener("click", ()=>$("resultDialog").close());
  $("reviewBtn").addEventListener("click", () => {
    const q=state.questions.find(q=>state.bookmarks.has(q.id));
    if(q){state.currentPart=q.part||"Part 1";updateNav();}
    else alert("You have not bookmarked any questions yet.");
  });
  $("settingsBtn").addEventListener("click", () => {
    $("settingMinutes").value=state.minutes;
    $("settingsDialog").showModal();
  });
  $("applySettings").addEventListener("click", e => {
    e.preventDefault(); state.minutes=Math.max(1,Number($("settingMinutes").value)||50);
    $("settingsDialog").close(); startTimer();
  });
  $("resetBtn").addEventListener("click", () => {
    if(!confirm("Reset answers and restart the timer?"))return;
    state.answers={};state.bookmarks.clear();state.submitted=false;startTimer();renderExam();
  });
  $("showInstructions").addEventListener("click", ()=>$("helpDialog").showModal());
  $("closeHelp").addEventListener("click", ()=>$("helpDialog").close());
  $("hidePassage").addEventListener("click", ()=>$("passageText").hidden=!$("passageText").hidden);

  // Load a published test.json first so every visitor sees the same teacher-prepared test.
  // If no published test exists, fall back to the last test saved in this browser.
  (async () => {
    try {
      const response = await fetch("test.json", {cache:"no-store"});
      if (response.ok) {
        const published = await response.json();
        if (Array.isArray(published.questions) && published.questions.length) {
          loadTest(published);
          $("setupPanel").hidden = true;
          $("editorPanel").hidden = true;
          return;
        }
      }
    } catch(e) { /* test.json is optional when developing locally */ }
    try {
      const saved=localStorage.getItem("phuongLanTest");
      if(saved) loadTest(JSON.parse(saved));
      else startTimer();
    } catch(e) { startTimer(); }
  })();
  $("examLayout").hidden = !state.questions.length;
})();