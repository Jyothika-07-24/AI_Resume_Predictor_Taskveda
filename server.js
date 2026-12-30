const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const safe = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, safe);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.docx', '.doc', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Unsupported file type. Please upload PDF, DOCX, DOC, or TXT.'));
  }
});

async function extractText(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  if (ext === '.pdf') {
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    return data.text || '';
  }
  if (ext === '.docx') {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value || '';
  }
  if (ext === '.doc' || ext === '.txt') {
    if (ext === '.doc') {
      try {
        const result = await mammoth.extractRawText({ path: filePath });
        if (result.value && result.value.trim().length > 30) return result.value;
      } catch (e) { /* fallback */ }
    }
    return fs.readFileSync(filePath, 'utf8');
  }
  throw new Error('Unsupported file format');
}

const SKILL_BANK = [
  'javascript','typescript','python','java','c++','c#','c','go','golang','rust','ruby','php','swift','kotlin','scala','r','matlab','perl','shell','bash','powershell','sql','nosql','html','css','sass','scss',
  'react','react.js','reactjs','next.js','nextjs','angular','vue','vue.js','svelte','node.js','nodejs','express','express.js','nestjs','django','flask','fastapi','spring','spring boot','.net','asp.net','laravel','rails','jquery','bootstrap','tailwind','redux','graphql','rest','restful','rest api','grpc',
  'machine learning','deep learning','data science','data analysis','data analytics','artificial intelligence','ai','nlp','natural language processing','computer vision','tensorflow','pytorch','keras','scikit-learn','sklearn','pandas','numpy','matplotlib','seaborn','statistics','data visualization','big data','data engineering','etl','data warehousing','feature engineering','model deployment',
  'aws','azure','gcp','google cloud','cloud computing','docker','kubernetes','k8s','terraform','ansible','jenkins','ci/cd','cicd','devops','linux','unix','git','github','gitlab','bitbucket','microservices','serverless','nginx',
  'mysql','postgresql','postgres','mongodb','redis','elasticsearch','oracle','sqlite','dynamodb','firebase','cassandra','mariadb','sql server',
  'agile','scrum','jira','confluence','figma','adobe xd','ui/ux','ux design','ui design','product management','project management','testing','unit testing','integration testing','selenium','cypress','jest','playwright','api','apis','system design','object oriented programming','oop','data structures','algorithms','dsa','debugging','performance optimization','security','cybersecurity','networking','operating systems',
  'communication','leadership','teamwork','problem solving','critical thinking','stakeholder management','documentation','presentation','mentoring','collaboration',
  'android','ios','react native','flutter','mobile development',
  'excel','power bi','tableau','sap','salesforce','hadoop','spark','kafka','airflow','snowflake','powerpoint','word','sharepoint'
];

const SKILL_ALIASES = {
  'react.js': 'react', 'reactjs': 'react', 'node.js': 'node.js', 'nodejs': 'node.js',
  'next.js': 'next.js', 'nextjs': 'next.js', 'vue.js': 'vue', 'express.js': 'express',
  'postgres': 'postgresql', 'golang': 'go', 'k8s': 'kubernetes', 'js': 'javascript',
  'ts': 'typescript', 'py': 'python', 'ml': 'machine learning', 'ai': 'artificial intelligence',
  'sklearn': 'scikit-learn', 'cicd': 'ci/cd', 'restful': 'rest api', 'rest': 'rest api',
  'google cloud platform': 'gcp', 'amazon web services': 'aws'
};

function normalizeText(text) {
  return (text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[\t]+/g, ' ')
    .replace(/[•·●◦▪▸►]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function lower(text) { return normalizeText(text).toLowerCase(); }

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasSkill(textLower, skill) {
  const s = skill.toLowerCase();
  if (s.length <= 2 || ['c++','c#','.net','r','c','go'].includes(s)) {
    const pattern = new RegExp('(^|[^a-z0-9+#.])' + escapeRegex(s) + '(?=$|[^a-z0-9+#.])', 'i');
    return pattern.test(textLower);
  }
  if (s.includes(' ') || s.includes('/') || s.includes('-') || s.includes('.')) {
    return textLower.includes(s);
  }
  const pattern = new RegExp('(^|[^a-z0-9+#])' + escapeRegex(s) + '(?=$|[^a-z0-9+#])', 'i');
  return pattern.test(textLower);
}

function canonicalSkill(skill) {
  const s = skill.toLowerCase().trim();
  return SKILL_ALIASES[s] || s;
}

function extractSkills(text) {
  const t = lower(text);
  const found = new Set();
  for (const skill of SKILL_BANK) {
    if (hasSkill(t, skill)) found.add(canonicalSkill(skill));
  }
  const extraPatterns = [
    /(?:experience (?:with|in|using)|knowledge of|proficiency in|proficient in|familiar(?:ity)? with|expertise in|skilled in|hands-on|working with|exposure to)\s+([a-z0-9+#.\/\- ]{2,40}?)(?:[,.;\n]| and | or | \(|$)/gi
  ];
  for (const re of extraPatterns) {
    let m;
    while ((m = re.exec(text)) !== null) {
      const candidate = m[1].trim().toLowerCase().replace(/\s+/g, ' ');
      if (candidate.length >= 2 && candidate.length <= 35) {
        for (const skill of SKILL_BANK) {
          if (hasSkill(candidate, skill)) found.add(canonicalSkill(skill));
        }
        if (/^[a-z][a-z0-9+#.\-]*(?: [a-z0-9+#.\-]+){0,2}$/.test(candidate) && !['the','and','or','a','an','to','for','of','in','on','with','is','are','as','be','this','that','you','we','our','their','new','other','multiple','various','modern','latest','relevant','related','strong','good','excellent'].includes(candidate)) {
          if (/[0-9+#.]|cloud|stack|studio|suite|platform|framework|library|tool/.test(candidate)) {
            found.add(candidate);
          }
        }
      }
    }
  }
  return Array.from(found);
}

function extractKeywords(text) {
  const t = lower(text);
  const stop = new Set(['the','and','for','with','that','this','you','are','our','will','have','from','your','job','role','work','working','experience','years','year','ability','skills','skill','knowledge','required','requirements','preferred','must','should','including','such','using','use','used','can','able','strong','good','well','team','within','across','into','more','than','other','also','not','but','per','may','who','what','when','where','how','all','any','both','each','etc','via','new','one','two','three','least','plus','join','about','make','help','support','build','building','develop','development','developing','create','creating','ensure','manage','management','managing','drive','driven','high','highly','best','practices','environment','candidate','position','responsibilities','qualification','qualifications','description','looking','seeking','ideal','opportunity','company']);
  const words = t.match(/[a-z][a-z0-9+#.\-]{2,}/g) || [];
  const freq = {};
  for (const w of words) {
    if (stop.has(w) || w.length < 3) continue;
    freq[w] = (freq[w] || 0) + 1;
  }
  return Object.entries(freq).sort((a,b) => b[1]-a[1]).slice(0, 60).map(x => x[0]);
}

function detectSections(resumeText) {
  const t = lower(resumeText);
  const sections = {
    contact: /(email|phone|linkedin|github|portfolio|@|\+?\d[\d\s\-]{7,})/.test(t),
    summary: /(summary|objective|profile|about me)/.test(t),
    experience: /(experience|employment|work history|professional background|internship)/.test(t),
    education: /(education|academic|university|college|bachelor|master|b\.tech|m\.tech|bsc|msc|mba|phd|degree)/.test(t),
    skills: /(\bskills\b|technical skills|technologies|tools|competencies)/.test(t),
    projects: /(projects|project experience|personal projects|academic projects)/.test(t),
    certifications: /(certifications|certificates|licenses|courses|achievements)/.test(t)
  };
  return sections;
}

function extractYearsExperience(text) {
  const t = lower(text);
  const patterns = [
    /(\d+)\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:experience|exp)/g,
    /(?:experience|exp)(?:\s+of)?\s*(\d+)\+?\s*(?:years?|yrs?)/g
  ];
  let max = 0;
  for (const re of patterns) {
    let m;
    while ((m = re.exec(t)) !== null) {
      const n = parseInt(m[1], 10);
      if (n > 0 && n < 50) max = Math.max(max, n);
    }
  }
  return max;
}

function analyze(resumeText, jdText) {
  const resumeLower = lower(resumeText);
  const jdLower = lower(jdText);

  const jdSkills = extractSkills(jdText);
  const resumeSkills = extractSkills(resumeText);

  const jdKeywords = extractKeywords(jdText);
  const resumeKeywords = new Set(extractKeywords(resumeText));

  const matchedSkills = [];
  const missingSkills = [];
  for (const skill of jdSkills) {
    const aliasEntries = Object.entries(SKILL_ALIASES).filter(([k,v]) => v === skill || k === skill).map(x => x[0]);
    const candidates = [skill, ...aliasEntries];
    const found = candidates.some(c => hasSkill(resumeLower, c));
    if (found) matchedSkills.push(skill);
    else missingSkills.push(skill);
  }

  const importantJdKeywords = jdKeywords.filter(k => !jdSkills.includes(k) && k.length > 3).slice(0, 25);
  const matchedKeywords = importantJdKeywords.filter(k => resumeLower.includes(k));
  const keywordOverlap = importantJdKeywords.length > 0 ? matchedKeywords.length / importantJdKeywords.length : 0.5;

  const sections = detectSections(resumeText);
  const sectionCount = Object.values(sections).filter(Boolean).length;
  const structureScore = Math.min(1, sectionCount / 6);

  const jdYears = extractYearsExperience(jdText);
  const resumeYears = extractYearsExperience(resumeText);
  let experienceScore = 0.6;
  if (jdYears > 0) {
    if (resumeYears >= jdYears) experienceScore = 1;
    else if (resumeYears > 0) experienceScore = Math.max(0.35, resumeYears / jdYears);
    else experienceScore = sections.experience ? 0.55 : 0.35;
  } else {
    experienceScore = sections.experience ? 0.8 : 0.5;
  }
  const educationScore = sections.education ? 1 : 0.4;
  const relevanceScore = (experienceScore * 0.6 + educationScore * 0.4);

  let skillScore;
  if (jdSkills.length === 0) {
    skillScore = keywordOverlap;
  } else {
    skillScore = matchedSkills.length / jdSkills.length;
  }

  const wordCount = resumeText.trim().split(/\s+/).filter(Boolean).length;
  let lengthScore = 0.5;
  if (wordCount >= 250 && wordCount <= 1200) lengthScore = 1;
  else if (wordCount >= 150) lengthScore = 0.75;
  else if (wordCount >= 80) lengthScore = 0.5;
  else lengthScore = 0.25;

  let rawScore = (skillScore * 0.60) + (keywordOverlap * 0.15) + (relevanceScore * 0.15) + (structureScore * 0.05) + (lengthScore * 0.05);
  if (matchedSkills.length >= 8) rawScore += 0.03;
  if (matchedSkills.length >= 15) rawScore += 0.02;
  if (wordCount < 80) rawScore -= 0.1;

  let score = Math.round(Math.max(0, Math.min(100, rawScore * 100)));

  let prediction, predictionLabel, predictionColor;
  if (score >= 70) {
    prediction = 'Shortlisted';
    predictionLabel = 'Strong match — this resume is likely to be shortlisted.';
    predictionColor = 'green';
  } else if (score >= 45) {
    prediction = 'Borderline';
    predictionLabel = 'Moderate match — the resume shows potential but needs improvement for this role.';
    predictionColor = 'amber';
  } else {
    prediction = 'Not Shortlisted';
    predictionLabel = 'Low match — the resume needs significant alignment with the job requirements.';
    predictionColor = 'red';
  }

  const suggestions = [];
  if (missingSkills.length > 0) {
    const topMissing = missingSkills.slice(0, 6);
    suggestions.push('Add or highlight these job-relevant skills if you have them: ' + topMissing.map(s => titleCase(s)).join(', ') + '.');
  }
  if (!sections.summary) suggestions.push('Add a concise professional summary at the top that mirrors the role title and key requirements.');
  if (!sections.experience) suggestions.push('Include a clear Work Experience section with role, company, dates, and impact-focused bullet points.');
  if (!sections.projects) suggestions.push('Add relevant projects with measurable outcomes and the technologies used to strengthen your fit.');
  if (!sections.skills) suggestions.push('Create a dedicated Skills section so ATS systems and recruiters can quickly spot your strengths.');
  if (wordCount < 200) suggestions.push('Expand your resume with more detail on accomplishments, tools used, and measurable results (aim for 300-800 words).');
  if (wordCount > 1200) suggestions.push('Tighten the resume to the most relevant 1-2 pages; remove older or unrelated details.');
  if (jdYears > 0 && resumeYears > 0 && resumeYears < jdYears) {
    suggestions.push(`The role asks for about ${jdYears}+ years of experience. Emphasize relevant internships, projects, or transferable experience to close the gap.`);
  }
  if (sections.experience && matchedKeywords.length < importantJdKeywords.length * 0.4) {
    suggestions.push('Mirror the job description language in your experience bullets (use similar terms for responsibilities and tools) to improve ATS alignment.');
  }
  if (suggestions.length === 0) {
    suggestions.push('Great alignment. Tailor your summary to this specific company and quantify a few achievements to make the resume stand out even more.');
  }

  const improvementSuggestion = suggestions[0];
  const extraSuggestions = suggestions.slice(1, 4);

  const highlights = [];
  if (matchedSkills.length > 0) highlights.push(`Matched ${matchedSkills.length} of ${jdSkills.length || matchedSkills.length} key skills from the job description.`);
  if (sections.experience) highlights.push('Work experience section detected.');
  if (sections.education) highlights.push('Education section detected.');
  if (resumeYears > 0) highlights.push(`Approximately ${resumeYears}+ year(s) of experience mentioned.`);
  if (highlights.length === 0) highlights.push('Resume text was extracted successfully. Add more structured sections for a stronger signal.');

  const breakdown = [
    { name: 'Skills Match', score: Math.round(skillScore * 100), weight: '60%', detail: jdSkills.length ? `${matchedSkills.length}/${jdSkills.length} required skills matched` : 'Based on keyword relevance' },
    { name: 'Keyword Relevance', score: Math.round(keywordOverlap * 100), weight: '15%', detail: `${matchedKeywords.length}/${importantJdKeywords.length || 0} important JD keywords found` },
    { name: 'Experience & Education', score: Math.round(relevanceScore * 100), weight: '15%', detail: sections.experience ? 'Relevant sections found' : 'Limited experience signals' },
    { name: 'Resume Structure', score: Math.round(((structureScore + lengthScore) / 2) * 100), weight: '10%', detail: `${sectionCount}/7 key sections detected` }
  ];

  return {
    score,
    prediction,
    predictionLabel,
    predictionColor,
    matchedSkills: matchedSkills.map(titleCase),
    missingSkills: missingSkills.map(titleCase),
    totalJdSkills: jdSkills.length,
    improvementSuggestion,
    extraSuggestions,
    highlights,
    breakdown,
    stats: {
      resumeWordCount: wordCount,
      jdWordCount: jdText.trim().split(/\s+/).filter(Boolean).length,
      matchedCount: matchedSkills.length,
      missingCount: missingSkills.length,
      sectionsDetected: sectionCount
    }
  };
}

function titleCase(s) {
  if (!s) return s;
  const upper = { 'sql':'SQL','nosql':'NoSQL','aws':'AWS','gcp':'GCP','api':'API','apis':'APIs','ui/ux':'UI/UX','ci/cd':'CI/CD','html':'HTML','css':'CSS','php':'PHP','oop':'OOP','dsa':'DSA','nlp':'NLP','etl':'ETL','iot':'IoT','bi':'BI','rest api':'REST API','graphql':'GraphQL','javascript':'JavaScript','typescript':'TypeScript','node.js':'Node.js','next.js':'Next.js','react native':'React Native','machine learning':'Machine Learning','deep learning':'Deep Learning','data science':'Data Science','data analysis':'Data Analysis','data analytics':'Data Analytics','artificial intelligence':'Artificial Intelligence','natural language processing':'Natural Language Processing','computer vision':'Computer Vision','power bi':'Power BI','big data':'Big Data','project management':'Project Management','product management':'Product Management','scikit-learn':'scikit-learn','.net':'.NET','c++':'C++','c#':'C#','mongodb':'MongoDB','postgresql':'PostgreSQL','mysql':'MySQL','github':'GitHub','gitlab':'GitLab','devops':'DevOps'};
  const key = s.toLowerCase().trim();
  if (upper[key]) return upper[key].trim();
  return s.split(' ').map(w => upper[w.toLowerCase()] || (w.length <= 3 && w === w.toUpperCase() ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
}

// Multer wrapper to return clean JSON errors
const uploadMiddleware = (req, res, next) => {
  const handler = upload.fields([{ name: 'resume', maxCount: 1 }, { name: 'jdFile', maxCount: 1 }]);
  handler(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File is too large. Please upload a file under 5 MB.' });
      }
      return res.status(400).json({ error: err.message || 'File upload failed.' });
    }
    next();
  });
};

// API
app.post('/api/analyze', uploadMiddleware, async (req, res) => {
  const cleanup = [];
  try {
    const resumeFile = req.files && req.files.resume && req.files.resume[0];
    const jdFile = req.files && req.files.jdFile && req.files.jdFile[0];

    if (!resumeFile) {
      return res.status(400).json({ error: 'Please upload a resume file (PDF, DOCX, or TXT).' });
    }
    cleanup.push(resumeFile.path);
    if (jdFile) cleanup.push(jdFile.path);

    let jdText = (req.body.jobDescription || '').trim();
    if (jdFile) {
      const jdFileText = await extractText(jdFile.path, jdFile.originalname);
      if (jdText && jdFileText.trim()) {
        jdText = jdText + '\n' + jdFileText;
      } else if (jdFileText.trim()) {
        jdText = jdFileText;
      }
    }

    if (!jdText || jdText.trim().length < 30) {
      return res.status(400).json({ error: 'Please provide a job description (paste text or upload a file) with at least a few requirements.' });
    }

    const resumeText = await extractText(resumeFile.path, resumeFile.originalname);
    if (!resumeText || resumeText.trim().length < 30) {
      return res.status(400).json({ error: 'Could not extract enough text from the resume. Please upload a text-based PDF, DOCX, or TXT file.' });
    }

    const result = analyze(resumeText, jdText);
    result.meta = {
      resumeName: resumeFile.originalname,
      jdSource: jdFile ? (req.body.jobDescription && req.body.jobDescription.trim() ? 'Pasted text + uploaded file' : 'Uploaded file') : 'Pasted text',
      analyzedAt: new Date().toISOString()
    };

    res.json(result);
  } catch (err) {
    console.error('Analyze error:', err);
    res.status(500).json({ error: err.message || 'Failed to analyze the resume. Please try again.' });
  } finally {
    for (const p of cleanup) {
      try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch (e) { /* ignore */ }
    }
  }
});

app.get('/api/health', (req, res) => res.json({ ok: true, name: 'AI Resume Predictor' }));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler (fallback)
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: err.message || 'Something went wrong. Please try again.' });
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception (kept alive):', err && err.stack ? err.stack : err);
});
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection (kept alive):', reason);
});

app.listen(PORT, () => {
  console.log(`AI Resume Predictor running at http://localhost:${PORT}`);
});
