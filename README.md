# Note App

A comprehensive, responsive, and accessible Note App built with HTML, CSS, and JavaScript. Designed for students with subject tagging, prioritization, dark/light mode, search, and full CRUD—all running entirely in the browser with `localStorage` persistence.

## Features

- Create, read, update, and delete notes
- Each note includes: unique ID (`Date.now()`), title, content, subject, priority, and creation timestamp
- LocalStorage persistence with graceful fallback to in-memory if unavailable
- Debounced, case-insensitive search across title, content, subject, and priority
- Subject filter dropdown and student-focused categories
- Priority levels (High/Medium/Low) with badges
- Dark/light mode toggle with persisted preference
- Modal dialog for add/edit with validation and smooth animations
- Responsive grid layout, mobile-first design, pastel theme
- Accessibility-minded (ARIA attributes, landmarks, `aria-live` updates)
- Console logging for development/debugging

## Project Structure

```
Note-App/
├─ index.html
├─ styles.css
├─ script.js
├─ favicon.svg
└─ README.md
```

## Getting Started (Local)

Open `index.html` directly in your browser, or serve the folder with a static server:

- Python: `python -m http.server 8000` (then visit `http://localhost:8000/Note-App/`)
- Node: `npx http-server` (visit the printed URL, ensure working directory is project root)

## Usage

- Use the search bar to filter notes in real-time
- Use the subject filter to narrow by category
- Click the floating “+” button to add a new note
- Click a note to set it as active (highlighted)
- Use the edit and delete buttons on each note
- Toggle dark/light mode with the moon/sun button; preference persists

## Validation Rules

- Title: required, max 50 characters
- Content: required, max 1000 characters
- Subject: one of Math, Science, History, Language, Art, Other
- Priority: High, Medium, or Low

## LocalStorage and Persistence

- Notes are stored under the key `note_app_notes_v1`
- If `localStorage` is blocked (incognito/private or policy), the app falls back to in-memory storage; data will not persist across reloads in that mode
- Theme preference is stored under `note_app_theme`

## Quality Assurance Checklist

- Browsers: Chrome, Firefox, Edge
- Devices:
  - Mobile: 320px–768px
  - Tablet: 768px–1024px
  - Desktop: ≥1024px
- Persistence:
  - Refresh the page to ensure notes persist
  - Restart the browser (non-incognito) to ensure persistence
  - Test in private/incognito: app should still work but may not persist

## Deployment (GitHub Pages)

1. Create a new GitHub repository and push the `Note-App` folder contents
2. Ensure `index.html` is at the root of the repo or adjust Pages settings accordingly
3. Go to Settings → Pages → set Source to `main` branch and root, or `/docs` if you place files there
4. Wait for Pages to build; your app will be available at `https://<username>.github.io/<repo>/`

For a repo where `Note-App` is a subfolder: either move files to repo root or configure Pages to use that subfolder (e.g., move files into `/docs` and set Pages to `/docs`).

## Performance Notes

- No external dependencies; pure HTML/CSS/JS
- Minimal animations; honors prefers-reduced-motion
- Efficient rendering using document fragments and debounced search

## Accessibility Notes

- Semantic structure with landmarks
- `role="dialog"`, `aria-modal`, and `aria-labelledby` for modal
- `aria-live` used for grid content changes
- Keyboard focus starts in the modal’s title field on open

## License

This project is provided for educational use. You may adapt it for personal or academic projects.