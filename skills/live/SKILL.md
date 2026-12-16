---
name: live
description: Open the live page in the browser - it shows what the manager and each agent are doing right now, the stage the page is at, which sections are built, and whether Claude is waiting for an answer. Usage `/flux:live`. Use when the user asks to see progress, the visual flow, the live page, or what the agents are doing.
---

# /flux:live

From the project's root folder:

```sh
node "${CLAUDE_PLUGIN_ROOT}/live/live.mjs" open
```

Tell the user it is open, in one line, with the address it printed as a link they can open again.
It updates by itself; nothing needs to be kept running. If the project was set up before the live
page existed, this also switches it on.
