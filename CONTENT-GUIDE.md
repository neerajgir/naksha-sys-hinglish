# Content Guide — System Design Notes (Hinglish Learning Site)

Har chapter ke liye 4 files hoti hain. **Ye rukh sirf 3 files tum (agent) likhte ho** — `lesson.md` pehle se import ho chuka hai, usko mat chhoo.

```
content/chapters/<slug>/
├── lesson.md        ← IMPORTED (repo notes, English + diagrams). READ-ONLY.
├── hinglish.md      ← tum likho: Hinglish theory (pehla padhne wala section)
├── code.json        ← tum likho: JS code snippets (reference implementations)
└── practice.json    ← tum likho: quiz + interview questions + tasks + coding challenges
```

Slug list dekhne ke liye: `content/curriculum.json` (chapters[].slug, modules).

---

## 1. `hinglish.md` — Hinglish Theory

Markdown, koi frontmatter nahi. Target: **60–120 lines**. Ye section pehle render hoga — iska kaam hai chapter ki poori samajh Hinglish mein de dena, taki aage ke English detailed notes sirf revise lagen.

Structure (mandatory):

```markdown
# <Chapter Title> — Hinglish mein

<2–3 line ka punchy intro: ye system hai kya, kyun bana, real world mein kahan>

## 1. <Concept ka naam — plain Hinglish>
...explainer paragraphs...

## 2. <Agle concept ka naam>
...

## 5 tak points (jo applicable ho)
## Interview mein kya bolna hai
<4–6 bullet points jo directly answer ban sakte hain>
```

Rules:

- **Hinglish tone:** natural, dost-si baat. E.g. *"Socho tumhe 1 second mein 10,000 requests aani hain..."*, *"Ab dhyan se — yahi real game hai"*. Hinglish words: matlab, kyunki, dekho, socho, bas, abhi, seedha, tootna, chalna, baat, scene, trick, scene ye hai.
- **Technical terms English mein hi rakho** (latency, throughput, replica, cache, shard, fan-out) — unko Hinglish mat banao.
- Har major concept ke saath **ek concrete number ya example** do (e.g. *"5000 req/s = 430M req/day"*).
- Jahan visual repo ke `lesson.md` mein hai, wahan aise likho: `> 📊 *Diagram `lesson.md` mein hai — "Token Bucket" section dekhna.*` (sirf jab relevant ho; zabardasti mat karo).
- Blockquote `>` = **"Yaad rakh" / pro-tip callout** — chapter ke 2–4 aise points jo interview mein kaam aayen.
- Code kabhi mat daalo `hinglish.md` mein — code `code.json` ka kaam hai.
- Jargon pehli baar explain karo, phir freely use karo.

---

## 2. `code.json` — JS Code Snippets

```json
{
  "snippets": [
    {
      "id": "kebab-slug",
      "title": "Token Bucket — JS implementation",
      "note": "Ek line Hinglish: ye snippet kya demonstrate kar raha hai.",
      "code": "class TokenBucket {\n  // pure JS, browser mein chalega\n}"
    }
  ]
}
```

- **3–5 snippets** per chapter, `id` unique kebab-case.
- Code **runnable plain JS** hona chahiye (ES2022, browser-compatible, koi import/module nahi, koi npm package nahi).
- Code ke andar **short Hinglish comments** chalega (`// tokens kam ho gaye to reject`).
- Har snippet ka `note` ek sentence ka Hinglish.
- Snippets teaching/reference hain — ye runnable tests ke saath nahi (tests `practice.json` challenges mein hain).
- JSON string escaping yaad rakhna: `\n`, `\"`.

---

## 3. `practice.json` — Practice Kit

```json
{
  "quiz": [
    {
      "q": "Question English/Hinglish dono chalega — clear rahe",
      "options": ["option A", "option B", "option C", "option D"],
      "answer": 1,
      "why": "1-line Hinglish explanation: sahi kyun hai / baaki kyun nahi."
    }
  ],
  "questions": [
    {
      "q": "Open-ended interview question (English mein, interviewer jaisa)",
      "answer": "Hinglish model answer — structured, 4–8 lines, tradeoffs ke saath."
    }
  ],
  "tasks": [
    {
      "id": "draw-token-bucket",
      "text": "Hinglish instruction — handsomething karna hai (diagram banao, numbers calculate karo, idea likho).",
      "hint": "Optional 1-line Hinglish hint."
    }
  ],
  "challenges": [
    {
      "id": "token-bucket",
      "title": "Token Bucket Rate Limiter",
      "brief": "Hinglish problem statement + exact function signature/behaviour.",
      "starterCode": "class TokenBucket {\n  constructor(capacity, refillPerSec) {\n    // tumhara code\n  }\n  allowRequest() {\n    // return true/false\n  }\n}",
      "tests": [
        "const b = new TokenBucket(2, 1);\nassert.equal(b.allowRequest(), true, 'pehle 2 request pass');",
        "const b = new TokenBucket(1, 1);\nb.allowRequest();\nassert.equal(b.allowRequest(), false, '3rd request reject');"
      ],
      "solution": "class TokenBucket {\n  // complete working solution with comments\n}"
    }
  ]
}
```

Counts (mandatory): **quiz 5–6**, **questions 3–4**, **tasks 3–5**, **challenges 1–2**.

Rules:

- `answer` (quiz) = 0-based index sahi option ka.
- `tests` har ek **independent** JS statement group hai — har test fresh `starterCode` ke saath chalta hai (shared `let/const` nahi bachega, isliye har test apna setup khud kare).
- Tests ke andar available hai: `assert(condition, message)`, `assert.equal(actual, expected, message)` (strict `===`). Assertion fail hone par error throw hota hai — test ka message Hinglish ho.
- Tests **deterministic** hon: koi `Date.now()`, `Math.random()`, network, timer nahi. (Agar time chahiye to design ko injectable banao, jaise `now = () => ...`.)
- `starterCode` deliberately incomplete (TODO comments ke saath) — user ko fill karna hai.
- `solution` = complete, correct, tests pass karne wala code (reference ke liye, "Show solution" button).
- `brief` Hinglish mein, par function signature/return type clearly English.
- Questions (interview style) ke answers Hinglish mein, lekin unke andar English technical terms.
- Sawaal **copy-paste nahi**, concept se nikalo — har quiz option plausible ho, `why` genuinely explain kare.

---

## Tone check (sab files par laagu)

- ✅ *"Token bucket mein ek bucket hai jisme tokens bharte jaate hain — jaise spare change ka gullak."*
- ❌ *"A token bucket is a rate limiting algorithm that utilizes a bucket metaphor."* (ye lesson.md ka kaam hai)
- ❌ Hinglish overdo: *"Ye algorithm tumhare liye bilkul sahi rahega mere dost"* (cringe) — crisp rakho.
- Har file **valid JSON / clean markdown** ho — JSON parse fail = content reject.
- Koi emoji spam nahi; headings mein emoji nahi. Occasional `📊`, `💡`, `⚠️` callouts theek hain.
