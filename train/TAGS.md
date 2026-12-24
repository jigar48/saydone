# How the training notes are marked

Invented voice notes, as a tradesperson, cleaner, carer or inspector would say them after a job, with the useful parts marked. They teach the small model that picks out details. They are never used for testing.

## File

Plain text. Each note starts with a line `# id | US` (or UK, IE, AU). Then one line for each clause (a part that says one thing), with a letter and a space in front. A line `---` stands where the speaker moves on to a different customer's job.

```
# a-001 | UK
o Right, that's [c Mrs Hartley's] done, [p fourteen Mill Lane], [d this morning].
b The kitchen tap was dripping
w so I fitted [q a] new [m mixer tap]
w and swapped the [m isolation valve].
$ The tap was [a sixty four pounds fifty] and the valve was, um, eight, no, [a nine pounds].
$ I was there two hours. No, make that [h three].
$ It's [r forty five pounds] an hour, plus VAT at [x twenty percent].
b The stopcock's seized solid
t and [n I]'ll come back [u next Thursday] to sort that.
```

Joining the lines of a note with spaces gives exactly what was said. Write numbers, prices, times and dates as words. No digits or symbols. Break lines where a new clause begins, also inside a sentence.

## The letter in front of a clause

| Letter | Clause says |
|---|---|
| w | something the speaker or their team did on this job |
| b | a fault, damage, risk, complaint or bad condition found |
| t | something still to be done, by anyone |
| $ | hours worked, rates, prices, charges, tax |
| o | anything else: greetings, who and where, chat, things that are fine, things that did not happen, someone else's prices, private plans, thinking aloud |

One action or one fault for each clause. If one clause does two things, choose by what matters most for the paperwork (a clause of work that also names a price is `w`, with the price marked).

## Marks inside a clause

Written `[letter words]`. Mark the words of the value itself, without "at", "for", "in".

| Mark | What | Notes |
|---|---|---|
| c | the customer: the person or business the job is for | with the title: `[c Mrs Hartley's]`. Not people who only happened to be there. Mark every time the customer is named, also a business: `[c the Lamb and Lantern]` |
| p | where the job was | house number, street, building, flat, floor, suite: `[p flat six, Larch House]`. A named building or site can be the place. If the business name is all that is said, it is `c` |
| d | the day the work was done | `[d today]`, `[d yesterday]`, `[d on Tuesday]` without "on": `on [d Tuesday]` |
| h | total time worked | `[h two and a half hours]`; for start and end times mark both: `from [h nine] till [h half eleven]`. If parts add up ("two hours Monday and three Tuesday") mark both |
| m | a part or material used on this job | the name without number or "of": `two tubes of [m sanitary silicone]`. Not tools, not things to buy later, not things looked at |
| q | how many of the part | `[q six] [m brackets]`, `[q a] new [m tap]`, `[q two] tubes of [m silicone]` |
| a | the price of a part | the whole amount |
| e | the price of one of several | `[e nine dollars] each` |
| r | price per hour for labor | |
| f | one fixed price for the labor or the whole job | |
| g | another charge: the amount | call-out, travel, parking, disposal |
| k | what that other charge is for | `[g thirty pounds] for the [k call-out]` |
| x | tax percent | `[x twenty percent]`; "no VAT" is `[x no VAT]` |
| n | who has to do a task | `[n I]'ll`, `[n my brother Curtis]`, `[n the office] needs to`. Leave it out when nobody is named. For "remind me to" mark `[n me]` |
| u | when a task is due | `[u by Friday]` without "by": `by [u Friday]`, `[u next week]`, `[u before the winter]` keeps "before" |

**Corrections:** mark only the value that counts in the end, and leave the wrong one unmarked: `[c Mrs Ferris]`, not the "Mrs Farrow" said before it. If the corrected value comes much later, still mark only that one.

**Leave unmarked** everything that is not a value of this job: a price someone else charges, a guess, last year's visit, an unsure amount, a charge the speaker then drops, a phone number, "plus VAT" with no rate.
