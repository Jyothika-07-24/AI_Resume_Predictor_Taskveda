# AI Resume Predictor

AI Resume Predictor is a web app that compares a resume against a job description and provides:
- Suitability score (0-100)
- Shortlisting prediction (Shortlisted / Borderline / Not Shortlisted)
- Matched and missing skills
- Improvement suggestions

## Features
- Upload resume (PDF, DOCX, DOC, TXT)
- Paste or upload job description
- Skill/keyword/structure-based analysis
- Modern, responsive UI
- Runs locally (no external API key required)

## Tech Stack
- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js, Express
- **Parsing:** pdf-parse, mammoth

## Run Locally
```bash
npm install
npm start
```

Open: http://localhost:3000

## Project Structure
```
ai-resume-predictor/
  public/
    index.html
    styles.css
    app.js
  server.js
  package.json
```
