# Lessons: checking a page

Read in full before starting. How lessons work, and how to write a draft: [README.md](README.md).

**Figma, the designer's reference and the approved plan always win over a lesson.** Each lesson says when
it applies; skip it everywhere else.

### Q-1: Size the check to what changed
- **Rule:** Before starting any checker, list what changed since the last QA, then choose:
  - **Small:** only content (a photo, a text, a link) or one style value, in one section, with no shared file and no field changed. Start NO checker agents. Check it yourself: only the changed item, at the Figma widths, plus one phone and one large screen. Skip the code and motion checks unless the change touches them. This is the one exception to "Fresh eyes"; write "small check, done by the QA agent" in the report.
  - **Medium:** one section's code, or a shared file. Start one checker, of the kind that fits, for the affected sections only.
  - **Full:** the page never had a QA, or the user said "check everything". Start the checkers as the QA steps describe.
  - Not sure between two sizes: take the smaller one and say so in the report. Repairs the last QA already tested and reported are not a reason to check again.
- **Applies to:** every QA run, before the first checker is started
- **Why:** three agents were started for one changed photo on a page that had already passed: the QA agent and two checkers, one of them for repairs the last QA had already tested. The steps say what to skip, but not how large a check should be
- **Check:** the report names the size chosen and the list of what changed; a small check started no checker agents, a medium one started one
- **Seen:** 2026-12-24, a home page checked again before it was marked complete
