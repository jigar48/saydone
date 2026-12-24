# How the test notes and answers are written

This guide was fixed before any test was run. Every person, business, address and price is invented.

A note is what a plumber, cleaner, carer, electrician, gardener or site inspector says into a phone after a job. Real people ramble, change their mind, put things in an odd order and leave things out. Write them like that, not like a form being read out.

## File

`notes.json` is an array of notes:

```json
{
  "id": "clear-01",
  "group": "clear",
  "trade": "plumber",
  "region": "UK",
  "recorded": "2026-03-10",
  "say": "Right, that's the job at Mrs Hartley's done, fourteen Mill Lane. ...",
  "jobs": [{
    "customer": ["Mrs Hartley", "Hartley"],
    "place": ["14 Mill Lane"],
    "date": "2026-03-10",
    "hours": 2.5,
    "work": [{ "text": "replaced the kitchen tap", "need": ["replac", "tap"] }],
    "problems": [{ "text": "isolation valve is seized", "need": ["valve", "seized"] }],
    "parts": [{ "name": "tap", "need": ["tap"], "qty": 1, "price": 38, "each": false }],
    "tasks": [{ "text": "order a new isolation valve", "need": ["order", "valve"], "who": "me", "due": "2026-03-13" }],
    "rate": 45, "fixed": null, "fees": [{ "name": "call-out", "need": ["call"], "price": 30 }],
    "tax": 20, "currency": "GBP",
    "optional": [{ "text": "stopcock is a bit stiff", "need": ["stopcock"] }]
  }]
}
```

`say` is exactly what the voice reads. Write every number, price, time and date as words, the way it is spoken. Write `[pause 1.5]` for a silence of 1.5 seconds. No digits, symbols, abbreviations such as "approx", or stage directions.

## Groups

| Group | What makes it hard |
|---|---|
| clear | Ordinary speech, no tricks beyond natural rambling |
| noise | Ordinary text; noise is added to the sound later |
| accent | Ordinary text; read by voices with other accents |
| fast | Ordinary text; read fast |
| pauses | "um", "er", false starts, repeated words, long pauses, some in the middle of a detail |
| corrections | The speaker corrects themselves: "two hours, no, make that three". Vary the wording a lot. Correct names, prices, days, amounts, who does what. Some corrections come much later in the note |
| missing | Several details are never said. Include near misses that tempt a guess: a price asked about but not agreed, "plus VAT" with no rate, a customer called only "the lady", "I'll let you know the hours" |
| several | Two or three jobs in one note, with different customers |
| numbers | Similar-sounding numbers: thirteen/thirty, fourteen/forty, fifteen/fifty, sixteen/sixty and so on, prices such as "one fifteen", "two forty", "nineteen ninety-nine", house numbers, fractions of an hour |
| nothing | Nothing that belongs on the paperwork: chat, a wrong button, a song, a shopping list, a complaint about traffic, a test of the microphone. `jobs` is `[]`. May contain tempting numbers, names and times |

## Answers

Only what was said. If it was not said, use `null` or an empty list. Never work out something a careful office worker could not point to in the words.

- **customer**: the person or business the job was for. List every spelling that sounds the same, with and without a title. A person who only happened to be there is not the customer.
- **place**: list acceptable forms, with house numbers as digits. The shortest acceptable form comes last.
- **date**: the day the work was done, as `YYYY-MM-DD`, worked out from `recorded`. "Today", "this morning" and "this afternoon" are the recorded day. A weekday alone is the most recent one, counting today. If no day is said, `null`, even if the job was clearly just finished.
- **hours**: total time worked, as a number. "From nine till half eleven" is 2.5. In a note with only a start time, `null`.
- **work**: things that were done, one item for each action. `need` holds the lower-case word beginnings that must all appear for the item to count. Two choices are written `"fix|repair"`. Use one to three, only the words that matter, exactly as they are said.
- **problems**: faults, damage, risks or complaints found, one item each.
- **parts**: materials or products used on the job. `qty` is the number said ("a", "an" and "one" are 1), otherwise `null`. `price` is the amount said, otherwise `null`. `each` is true when the price is for one of several ("eight pounds each"). Tools are not parts. Things to buy later are tasks, not parts.
- **tasks**: what still has to be done. `who` is `"me"` when the speaker will do it ("I'll", "I need to", "remind me", "we'll"), the name or role if someone else is named, otherwise `null`. `due` is a date when one can be worked out, the words themselves when it is vague ("next week", "before winter"), otherwise `null`. A weekday alone is the next one after the recorded day. "Next Friday" is the Friday of the following Monday-to-Sunday week. "End of the week" is that week's Friday, "end of the month" the last day of the month, "in two weeks" 14 days on.
- **rate**: price per hour for labor. **fixed**: one price for the labor or the whole job. Never both, unless both were said.
- **fees**: other charges, such as call-out, travel, parking or disposal.
- **tax**: the percentage, only if the number was said. "No VAT" or "tax free" is 0.
- **currency**: `GBP` (pounds, quid, p), `USD` (dollars, bucks), `EUR`, or `null` if no currency word was said.
- **optional**: things that were said and that a reasonable person might or might not list as work, a problem, a part or a task. They count neither for nor against. Use sparingly.
- **Small rulings**: "this weekend" stays as words. "Tonight" is the recorded day. A currency word counts even when its price does not. "The load" and "the tin" have no `qty`. One rate said for several jobs belongs to each of them. "Replaced the tap and the trap" is two work items when both objects matter.
- After a correction, only the corrected value counts.

## Scoring

| Result | Meaning |
|---|---|
| Correct | The value matches the answer |
| Wrong | The note gave a value, and the app filled in a different one |
| Missed | The note gave a value, and the app left it blank |
| Invented | The app filled in something that the note did not give for that field. In lists, this is any item that matches no answer, even if the words were said |

Capital letters, punctuation and titles do not matter. Numbers must be equal. Every spoken amount, name and date has to be right as heard: a misheard name counts as wrong.
