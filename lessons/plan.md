# Lessons: planning a page

Read in full before starting. How lessons work, and how to write a draft: [README.md](README.md).

**Figma, the designer's reference and the approved plan always win over a lesson.** Each lesson says when
it applies; skip it everywhere else.

### P-1: Download a private reference through the signed-in Chrome, and ask only when that fails
- **Rule:** When a reference file or link is refused or shows a sign-in page, do not ask first: download it straight away through the user's signed-in Chrome (`GUIDE-PLAN.md` → P1b, step 2b, which also sets the limits: only the links in the designer's notes, only downloading). An agent without the browser tool lists the links in its report and the main chat downloads them at once. Ask the user only when that fails, with every failed link in one question, the note it belongs to, and the ways left: the user downloads the files and says when they are in Downloads, or the owner shares them with "Anyone with the link". Mark a link as opened only when the file is saved in `ref-videos/` and has been watched.
- **Applies to:** every plan whose designer's notes link to a file or page that needs a sign-in
- **Why:** 3 of 3 videos were refused (401) and the plan only asked for the owner to share them. The user could open all three in their own signed-in browser the whole time. The plan went to approval without them, and listed one hover effect as our own addition although a video's title names it. Later, 4 private videos stopped the work with a question although the signed-in Chrome was the answer every time: the user asked for it to be used without asking.
- **Check:** every private link in the plan's notes table has either a local path to a file that `ffprobe` reads, or the reason the Chrome download failed and the user's choice written beside it
- **Seen:** 2026-12-23, header and footer plan; again: 2026-12-28, page plan with four private videos
