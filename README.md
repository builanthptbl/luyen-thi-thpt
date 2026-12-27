# PHUONG LAN ENGLISH PRACTICE

A static English test website that can be hosted free with GitHub Pages.

## Features
- Two-pane exam layout: passage on the left, questions on the right.
- Countdown timer, Part navigation, answer selection and bookmarks.
- Upload a text-based PDF and extract text in the browser using PDF.js.
- Detects many numbered multiple-choice questions with A/B/C/D options.
- Edit extracted questions and enter the correct answer key.
- Add questions manually, save the test in the current browser, export/import test JSON.
- Automatic scoring for questions with a supplied answer key.

## Important limitations
- This is a static website. PDF processing happens locally in the browser; the PDF is not uploaded to GitHub or a server.
- It does not use an AI service and cannot reliably understand every PDF layout.
- Scanned/image-only PDFs require OCR before import.
- Multi-column layouts, complex tables, answer keys on separate pages and passage/question layouts may need manual editing.
- The PDF parser is a best-effort starter parser. Review every imported question, option, passage and answer before assigning the test.
- Do not treat an empty answer key as a correct answer. Enter the correct answer in the editor.
- PDF.js is loaded from cdnjs, so an internet connection is required when opening the website.

## Upload to GitHub
1. Sign in at https://github.com
2. Create a new **Public** repository, for example `phuong-lan-english-practice`.
3. Choose **Add file → Upload files**.
4. Upload `index.html`, `style.css`, `app.js`, `test.json`, and `README.md` from this folder.
5. Click **Commit changes**.
6. Open **Settings → Pages**.
7. Under **Build and deployment**, choose **Deploy from a branch**.
8. Select branch `main` and folder `/ (root)`, then click **Save**.
9. Wait for GitHub Pages to publish. Your site URL will look like:
   `https://YOUR-USERNAME.github.io/phuong-lan-english-practice/`

## How to use
1. Open your GitHub Pages URL.
2. Click **Upload PDF** and select a PDF with selectable text.
3. Wait for extraction. The PDF text appears in the passage area and detected questions appear in the editor.
4. Review each prompt and option. Correct any extraction mistakes.
5. Select the correct answer for every question and add explanations if desired.
6. Assign Part names (Part 1, Part 2, etc.) to group questions in the navigation.
7. Set the title and time limit, then click **Save test in this browser**.
8. Click **Export test JSON** to download a portable copy of the prepared test.
9. Students can use the same published website, but their answers are local to their browser session. For separate classes or secure student records, a backend/database and teacher dashboard are needed.

## Data privacy
The PDF is processed in the user's browser. This starter project does not send PDF contents to a server. Exported JSON contains the test content and answer key; share it only with people who should have access to the answers.


## Publish the PDF-converted test for students
1. On the teacher's browser, upload the PDF and review all extracted questions.
2. Enter the correct answer key and explanations in the Question editor.
3. Click **Export test JSON**. This downloads `english-test.json`.
4. Rename that downloaded file to `test.json`.
5. In the GitHub repository, replace the existing `test.json` with the new file and commit the change.
6. After GitHub Pages redeploys, all students visiting the site will see the published test automatically.
7. Keep the answer key private: the correct answers are included in `test.json` for client-side automatic marking. This is suitable for practice, not secure high-stakes examinations.
