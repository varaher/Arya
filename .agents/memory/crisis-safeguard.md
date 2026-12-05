---
name: Crisis safeguard
description: Rules for the deterministic suicide/self-harm check that runs before the LLM in chat, voice and rehearsal.
---

The helpline block (Tele-MANAS 14416, emergency 112) is appended by the server after the LLM stream, never left to the model. A flagged message must also skip the response cache (no reuse of a crisis reply) and goal/reminder detection.
**Why:** in testing, the response cache stored a crisis reply, and the goal detector made a "seek help for suicidal thoughts" task that would have sent push reminders.
**How to apply:** any new path that calls the LLM on user text (new section, new endpoint) must call detectCrisisRisk first and append getCrisisSupportBlock on a match. Logs carry only a flag and a timestamp — no text, no user id. Language of the block follows the script of the user's message first, then the language code.
