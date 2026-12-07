# Faculty Curriculum Management System (VJCET)

A personal academic resource portal for **Saila B**, Assistant Professor, Department of Computer Science and Engineering, Viswajyothi College of Engineering and Technology (VJCET). Students browse learning materials by **Academic Year → Branch → Semester → Subject → Module**.

This is an individual faculty portal, not the official college website.

## 1. Technology
HTML5, CSS3 and vanilla JavaScript only. Content lives in local JSON files. No frameworks, no build step, no npm, no backend, no external services.

## 2. Folder structure
```
index.html  subjects.html  subject.html  archive.html  profile.html
css/style.css
js/config.js        <- faculty details (edit this)
js/app.js           <- application logic (do not edit)
assets/faculty-photo.jpg  assets/college-logo.png   <- placeholders, replace them
materials/
  academic-index.json            <- registry of ALL subjects
  2026-2027/CSE/S3/oops/
    subject.json                 <- subject details + module list
    materials.json               <- list of files shown to students
    syllabus/ modules/module-01..04/ assignments/ lab-materials/
    sample-programs/ question-papers/ references/ additional-resources/
```

## 3. Run it locally (important)
The site loads JSON with `fetch`, so it **must be served over HTTP**. Double-clicking an HTML file will not work.
- VS Code: install **Live Server**, right-click `index.html` → *Open with Live Server*.
- Or, with Python installed: open a terminal in this folder and run `python -m http.server 8000`, then visit http://localhost:8000.

## 4. Edit your details
Open `js/config.js`. Change names, qualifications, expertise, colours, welcome message and current academic year. Leave a value as `""` or `[]` to hide it.
Items still to fill in: `bio` (hidden while empty), `phone`, LinkedIn and Google Scholar links, `achievements`, and the publication citation list (`publications`; currently only the count, 1, is shown).

## 5. Replace the photo and logo
Overwrite `assets/faculty-photo.jpg` and `assets/college-logo.png` with your own files (same names). The supplied images are neutral placeholders. Use the official VJCET logo only with permission.

## 6. Add materials
1. Put the file in the subject folder, e.g. `materials/2026-2027/CSE/S3/oops/modules/module-02/overloading.pdf`.
2. Add an entry to that subject's `materials.json`:
```json
{
  "title": "Overloading Slides",
  "category": "modules",
  "module": "module-02",
  "type": "Presentation",
  "file": "modules/module-02/overloading.pdf",
  "description": "Method overloading with examples."
}
```
- `file` is relative to the subject folder.
- `module` is optional; without it the item appears under its category (e.g. `assignments`, `references`).
- Any new category key works; add a nice display name in `config.js` → `categories` if you like.
- Filenames with spaces are fine.
3. Refresh the page.

To **remove or rename** a file, delete/rename it and update (or delete) its entry in `materials.json`.

Supported previews: PDF, images, TXT, Markdown, CSV, and source code (Python, C, C++, Java, JavaScript, SQL). DOC/DOCX, PPT/PPTX, XLS/XLSX and ZIP are download-only. Code is shown as text and never executed.

## 7. Add a subject
1. Create `materials/<year>/<branch>/<semester>/<subject-folder>/` (lowercase, hyphens).
2. Copy `subject.json` and `materials.json` from an existing subject and edit them.
3. Create the folders you need (`modules/module-01`, ...).
4. Register it in `materials/academic-index.json`:
```json
{
  "id": "2026-2027-cse-s5-dbms",
  "academicYear": "2026-2027",
  "branch": "CSE",
  "semester": "S5",
  "subjectName": "Database Management Systems",
  "subjectCode": "YOUR-CODE",
  "path": "materials/2026-2027/CSE/S5/database-management-systems/"
}
```
Every `id` must be unique (letters, digits, hyphens), and `path` must start with `materials/` and end with `/`.

## 8. Add a module
Create `modules/module-05/`, add `{ "id": "module-05", "name": "Your Module Name" }` to `subject.json`, and register its files in `materials.json`.

## 9. Add a new year, branch or semester
Nothing special: just add subjects to `academic-index.json` with the new `academicYear`, `branch` or `semester` value. Filters are built automatically.
The **Academic Archive** shows every year earlier than `currentAcademicYear` in `config.js`. When a new year starts, change that value and last year's subjects move to the archive.

## 10. Troubleshooting
- **"Could not load" / blank page**: you opened the file directly. Use a web server (section 3).
- **Subject missing**: check it is in `academic-index.json` and the JSON has no missing commas or quotes (paste into jsonlint.com).
- **"Resources: —" on a card**: `subject.json` or `materials.json` is missing or invalid at the given `path`.
- **File does not open**: the `file` value does not match the real filename (case-sensitive on most servers).
- **Changes not visible**: hard refresh (Ctrl+Shift+R).
- Paths containing `..` or starting with `/` are deliberately rejected.

## 11. Privacy
Publish only materials you are allowed to share. Do not upload confidential documents, student data, answer keys, restricted exam papers or passwords. All files under `materials/` are public once hosted.
The sample materials in the OOPS folder are **demonstration content**, not official college resources; replace them with your own.
