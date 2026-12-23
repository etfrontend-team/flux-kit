# Lessons: planning a page

Read in full before starting. How lessons work, and how to write a draft: [README.md](README.md).

**Figma, the designer's reference and the approved plan always win over a lesson.** Each lesson says when
it applies; skip it everywhere else.

### P-1: Offer every way to reach a private reference
- **Rule:** When a reference file or link is refused or shows a sign-in page, list every such link in one question in the report, with the note it belongs to, and offer three ways: the user downloads the files and says when they are in Downloads; the main chat downloads them through the user's signed-in Chrome, only after the user says yes; or the owner shares them with "Anyone with the link". Mark a link as opened only when the file is saved in `ref-videos/` and has been watched.
- **Applies to:** every plan whose designer's notes link to a file or page that needs a sign-in
- **Why:** 3 of 3 videos were refused (401) and the plan only asked for the owner to share them. The user could open all three in their own signed-in browser the whole time. The plan went to approval without them, and listed one hover effect as our own addition although a video's title names it. The guide offers sharing the file or connecting Drive, but not the browser the user is already signed in to.
- **Check:** every refused link in the plan's notes table has the user's choice written beside it, and every video marked as opened has a local path to a file that `ffprobe` reads
- **Seen:** 2026-12-23, header and footer plan
