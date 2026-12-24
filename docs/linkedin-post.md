# LinkedIn post

Attach `saydone-demo.mp4`, with `thumbnail.png` as the cover. The numbers come from `reports/final.md`.

---

I built an app that turns a one-minute voice note into a job report, a task list and a draft invoice.

On the notes I tuned it with, it got 77% of the details right. On 110 new ones: 60%.

It's called Saydone. A plumber, cleaner or carer talks after a job, and the papers fill in. The AI runs on their own device. No server, no account, no upload.

I kept those 110 notes aside and ran them once. Of 1,627 details, 979 were right, 140 wrong and 508 missed. It also filled in 198 things it shouldn't have.

Names were the hardest: only 31% of customers came out right.

So I'd call it a fast first draft, not finished paperwork. That is why it's built around checking:

→ tap any detail to see the exact words and hear that moment
→ say "two hours, no, make that three" and it uses three
→ if a word was unclear, it asks
→ plain code does the sums, not AI
→ the invoice always says "draft", and nothing is sent

The test voices are computer-made, which are easier than real ones. Every mistake is listed in the repo.

Try it: https://jigar48.github.io/saydone/
Code, test notes and reports: https://github.com/jigar48/saydone

If your team loses evenings to paperwork, I'd be glad to talk.

#AI #SpeechRecognition #Privacy #TypeScript #OpenSource
