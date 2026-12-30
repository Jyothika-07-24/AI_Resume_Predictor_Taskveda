(() => {
  const form = document.getElementById('analyzeForm');
  const resumeInput = document.getElementById('resumeInput');
  const resumeDropzone = document.getElementById('resumeDropzone');
  const resumeIdle = document.getElementById('resumeIdle');
  const resumeSelected = document.getElementById('resumeSelected');
  const resumeName = document.getElementById('resumeName');
  const resumeSize = document.getElementById('resumeSize');
  const resumeBadge = document.getElementById('resumeBadge');
  const removeResume = document.getElementById('removeResume');

  const jdText = document.getElementById('jdText');
  const jdFileInput = document.getElementById('jdFileInput');
  const jdFileName = document.getElementById('jdFileName');
  const removeJdFile = document.getElementById('removeJdFile');
  const sampleJdBtn = document.getElementById('sampleJdBtn');

  const analyzeBtn = document.getElementById('analyzeBtn');
  const resetBtn = document.getElementById('resetBtn');
  const formError = document.getElementById('formError');

  const resultsPlaceholder = document.getElementById('resultsPlaceholder');
  const resultsLoading = document.getElementById('resultsLoading');
  const resultsContent = document.getElementById('resultsContent');
  const analyzedMeta = document.getElementById('analyzedMeta');

  const scoreRing = document.getElementById('scoreRing');
  const scoreNumber = document.getElementById('scoreNumber');
  const predictionBadge = document.getElementById('predictionBadge');
  const predictionText = document.getElementById('predictionText');
  const predictionDesc = document.getElementById('predictionDesc');
  const statMatched = document.getElementById('statMatched');
  const statMissing = document.getElementById('statMissing');
  const statSections = document.getElementById('statSections');
  const breakdownList = document.getElementById('breakdownList');
  const matchedSkillsEl = document.getElementById('matchedSkills');
  const missingSkillsEl = document.getElementById('missingSkills');
  const suggestionMain = document.getElementById('suggestionMain');
  const suggestionList = document.getElementById('suggestionList');
  const highlightsList = document.getElementById('highlightsList');

  const RING_CIRCUMFERENCE = 2 * Math.PI * 52; // r=52
  scoreRing.style.strokeDasharray = String(RING_CIRCUMFERENCE);
  scoreRing.style.strokeDashoffset = String(RING_CIRCUMFERENCE);

  const SAMPLE_JD = `Job Title: Full Stack Developer (Entry to Mid-Level)

About the Role:
We are looking for a motivated Full Stack Developer to join our product team. You will build and maintain web applications, collaborate with designers and backend engineers, and deliver reliable features for our users.

Responsibilities:
- Develop responsive web applications using React.js and modern JavaScript (ES6+)
- Build and maintain REST APIs using Node.js and Express
- Work with databases such as MongoDB or PostgreSQL to design and query data
- Collaborate with the team using Git and participate in code reviews
- Write clean, maintainable code and debug issues across the stack
- Work in an Agile/Scrum environment and contribute to sprint planning

Required Skills & Qualifications:
- Bachelor's degree in Computer Science, Engineering, or a related field
- 1+ years of experience in web development (internships/projects accepted)
- Strong knowledge of JavaScript, HTML, CSS, and React
- Experience with Node.js, Express, and REST API development
- Familiarity with SQL or NoSQL databases (MongoDB/MySQL/PostgreSQL)
- Understanding of data structures, algorithms, and OOP concepts
- Experience with Git/GitHub and basic CI/CD workflows
- Good problem-solving and communication skills

Nice to Have:
- Experience with TypeScript, Next.js, or Redux
- Exposure to cloud platforms (AWS/Azure/GCP) and Docker
- Basic knowledge of testing tools like Jest or Cypress`;

  function showError(message) {
    formError.textContent = message;
    formError.style.display = 'block';
  }
  function clearError() {
    formError.textContent = '';
    formError.style.display = 'none';
  }

  function formatBytes(bytes) {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function fileExt(name) {
    const parts = (name || '').split('.');
    return parts.length > 1 ? parts.pop().toUpperCase() : 'FILE';
  }

  function setResumeFile(file) {
    if (!file) return;
    const allowed = ['.pdf', '.docx', '.doc', '.txt'];
    const ext = '.' + (file.name.split('.').pop() || '').toLowerCase();
    if (!allowed.includes(ext)) {
      showError('Unsupported resume format. Please upload a PDF, DOCX, DOC, or TXT file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showError('Resume file is too large. Please upload a file under 5 MB.');
      return;
    }
    clearError();
    // assign to input via DataTransfer
    const dt = new DataTransfer();
    dt.items.add(file);
    resumeInput.files = dt.files;
    resumeName.textContent = file.name;
    resumeSize.textContent = formatBytes(file.size);
    resumeBadge.textContent = fileExt(file.name).slice(0, 4);
    resumeIdle.style.display = 'none';
    resumeSelected.style.display = 'flex';
    resumeDropzone.classList.add('has-file');
  }

  function clearResume() {
    resumeInput.value = '';
    resumeName.textContent = '';
    resumeSize.textContent = '';
    resumeIdle.style.display = 'flex';
    resumeSelected.style.display = 'none';
    resumeDropzone.classList.remove('has-file');
  }

  // Dropzone events
  resumeDropzone.addEventListener('click', (e) => {
    if (e.target.closest('#removeResume')) return;
    resumeInput.click();
  });
  resumeDropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      resumeInput.click();
    }
  });
  resumeInput.addEventListener('change', () => {
    if (resumeInput.files && resumeInput.files[0]) setResumeFile(resumeInput.files[0]);
  });
  removeResume.addEventListener('click', (e) => {
    e.stopPropagation();
    clearResume();
  });

  ['dragenter', 'dragover'].forEach(evt => {
    resumeDropzone.addEventListener(evt, (e) => { e.preventDefault(); resumeDropzone.classList.add('dragover'); });
  });
  ['dragleave', 'drop'].forEach(evt => {
    resumeDropzone.addEventListener(evt, (e) => { e.preventDefault(); resumeDropzone.classList.remove('dragover'); });
  });
  resumeDropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) setResumeFile(file);
  });

  // JD file
  jdFileInput.addEventListener('change', () => {
    const file = jdFileInput.files && jdFileInput.files[0];
    if (file) {
      jdFileName.textContent = file.name;
      jdFileName.classList.add('has-file');
      removeJdFile.style.display = 'inline-flex';
    } else {
      clearJdFile();
    }
  });
  function clearJdFile() {
    jdFileInput.value = '';
    jdFileName.textContent = 'No file chosen';
    jdFileName.classList.remove('has-file');
    removeJdFile.style.display = 'none';
  }
  removeJdFile.addEventListener('click', clearJdFile);

  // Sample JD
  sampleJdBtn.addEventListener('click', () => {
    jdText.value = SAMPLE_JD;
    clearError();
    jdText.focus();
  });

  // Reset
  resetBtn.addEventListener('click', () => {
    form.reset();
    clearResume();
    clearJdFile();
    clearError();
    showPlaceholder();
    analyzedMeta.style.display = 'none';
    analyzedMeta.textContent = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  function showPlaceholder() {
    resultsPlaceholder.style.display = 'block';
    resultsLoading.style.display = 'none';
    resultsContent.style.display = 'none';
  }
  function showLoading() {
    resultsPlaceholder.style.display = 'none';
    resultsLoading.style.display = 'block';
    resultsContent.style.display = 'none';
  }
  function showResults() {
    resultsPlaceholder.style.display = 'none';
    resultsLoading.style.display = 'none';
    resultsContent.style.display = 'block';
  }

  function setLoading(isLoading) {
    analyzeBtn.disabled = isLoading;
    analyzeBtn.querySelector('.btn-text').textContent = isLoading ? 'Analyzing...' : 'Analyze Resume';
  }

  function animateScore(target) {
    const duration = 1100;
    const start = performance.now();
    const from = 0;
    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const value = Math.round(from + (target - from) * eased);
      scoreNumber.textContent = String(value);
      const offset = RING_CIRCUMFERENCE - (value / 100) * RING_CIRCUMFERENCE;
      scoreRing.style.strokeDashoffset = String(offset);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function colorForScore(score) {
    if (score >= 70) return '#2FA86F';
    if (score >= 45) return '#E0A33A';
    return '#E06A6A';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderChips(container, items, type) {
    container.innerHTML = '';
    if (!items || items.length === 0) {
      const note = document.createElement('p');
      note.className = 'empty-note';
      note.textContent = type === 'matched' ? 'No matching skills detected yet.' : 'No major missing skills detected. Nice work!';
      container.appendChild(note);
      return;
    }
    items.forEach(item => {
      const chip = document.createElement('span');
      chip.className = 'chip ' + (type === 'matched' ? 'chip-match' : 'chip-missing');
      chip.textContent = item;
      container.appendChild(chip);
    });
  }

  function renderBreakdown(breakdown) {
    breakdownList.innerHTML = '';
    (breakdown || []).forEach(item => {
      const wrapper = document.createElement('div');
      wrapper.className = 'breakdown-item';

      const top = document.createElement('div');
      top.className = 'breakdown-top';

      const name = document.createElement('div');
      name.className = 'breakdown-name';
      name.innerHTML = escapeHtml(item.name) + ' <span>(' + escapeHtml(item.weight) + ')</span>';

      const score = document.createElement('div');
      score.className = 'breakdown-score';
      score.textContent = item.score + '%';

      top.appendChild(name);
      top.appendChild(score);

      const track = document.createElement('div');
      track.className = 'breakdown-track';
      const fill = document.createElement('div');
      fill.className = 'breakdown-fill ' + (item.score >= 70 ? 'good' : item.score >= 45 ? 'ok' : 'low');
      fill.style.width = '0%';
      track.appendChild(fill);

      const detail = document.createElement('p');
      detail.className = 'breakdown-detail';
      detail.textContent = item.detail || '';

      wrapper.appendChild(top);
      wrapper.appendChild(track);
      wrapper.appendChild(detail);
      breakdownList.appendChild(wrapper);

      // animate after paint
      requestAnimationFrame(() => {
        requestAnimationFrame(() => { fill.style.width = Math.max(0, Math.min(100, item.score)) + '%'; });
      });
    });
  }

  function renderResults(data) {
    const score = Math.max(0, Math.min(100, Number(data.score) || 0));

    // ring color
    scoreRing.style.stroke = colorForScore(score);
    // reset then animate
    scoreRing.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
    scoreNumber.textContent = '0';
    animateScore(score);

    // prediction
    predictionBadge.className = 'prediction-badge ' + (data.predictionColor || 'amber');
    predictionText.textContent = data.prediction || '-';
    predictionDesc.textContent = data.predictionLabel || '';

    // stats
    statMatched.textContent = String(data.stats ? data.stats.matchedCount : (data.matchedSkills || []).length);
    statMissing.textContent = String(data.stats ? data.stats.missingCount : (data.missingSkills || []).length);
    statSections.textContent = String(data.stats ? data.stats.sectionsDetected : 0) + '/7';

    // breakdown
    renderBreakdown(data.breakdown || []);

    // skills
    renderChips(matchedSkillsEl, data.matchedSkills || [], 'matched');
    renderChips(missingSkillsEl, data.missingSkills || [], 'missing');

    // suggestion
    suggestionMain.textContent = data.improvementSuggestion || 'No suggestion available.';
    suggestionList.innerHTML = '';
    (data.extraSuggestions || []).forEach(tip => {
      const li = document.createElement('li');
      li.textContent = tip;
      suggestionList.appendChild(li);
    });

    // highlights
    highlightsList.innerHTML = '';
    (data.highlights || []).forEach(h => {
      const li = document.createElement('li');
      li.textContent = h;
      highlightsList.appendChild(li);
    });

    // meta
    if (data.meta) {
      const when = new Date(data.meta.analyzedAt);
      const timeStr = isNaN(when.getTime()) ? '' : when.toLocaleString();
      analyzedMeta.innerHTML = '<strong>File:</strong> ' + escapeHtml(data.meta.resumeName || 'Resume') +
        '<br><strong>JD:</strong> ' + escapeHtml(data.meta.jdSource || 'Pasted text') +
        (timeStr ? '<br><strong>Analyzed:</strong> ' + escapeHtml(timeStr) : '');
      analyzedMeta.style.display = 'block';
    }

    showResults();
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();

    const file = resumeInput.files && resumeInput.files[0];
    const jd = (jdText.value || '').trim();
    const jdFile = jdFileInput.files && jdFileInput.files[0];

    if (!file) {
      showError('Please upload your resume (PDF, DOCX, or TXT).');
      resumeDropzone.focus();
      return;
    }
    if (!jd && !jdFile) {
      showError('Please paste a job description or upload a JD file.');
      jdText.focus();
      return;
    }
    if (jd && jd.length < 30 && !jdFile) {
      showError('The job description looks too short. Please add more detail about the role requirements.');
      jdText.focus();
      return;
    }

    const fd = new FormData();
    fd.append('resume', file);
    fd.append('jobDescription', jd);
    if (jdFile) fd.append('jdFile', jdFile);

    setLoading(true);
    showLoading();

    // Scroll results into view on mobile
    if (window.innerWidth < 1120) {
      document.getElementById('resultsPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        body: fd
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong while analyzing the resume.');
      }
      renderResults(data);
    } catch (err) {
      console.error(err);
      showError(err.message || 'Could not connect to the server. Please make sure the app is running and try again.');
      showPlaceholder();
    } finally {
      setLoading(false);
    }
  });
})();