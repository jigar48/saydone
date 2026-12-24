# LinkedIn post

Attach `saydone-demo.mp4`, with `thumbnail.png` as the cover. The numbers come from `reports/final2.md`.

---

I built an app that turns a one-minute voice note into a job report, a task list and a draft invoice.

It got 67% of the details right on 110 voice notes it had never heard. The first version gets 55% on the same notes.

It's called Saydone. A plumber, cleaner or carer talks after a job, and the papers fill in. The AI runs on their own device. No server, no account, no upload.

Version 1 used hand-written rules. They worked on the examples they were written for and fell apart on new ones. For version 2 I taught a small language model (34 MB) to spot the useful words, and kept plain code for the sums, dates and corrections.

I kept the new test notes aside and ran them once. Of 1,631 details, 1,092 were right, 208 wrong and 331 missed. It also filled in 172 things it shouldn't have.

Most of what's left is mishearing. Given the exact words, it gets 84%.

So I'd call it a fast first draft, not finished paperwork. That is why it's built around checking:

→ tap any detail to see the exact words and hear that moment
→ say "two hours, no, make that three" and it uses three
→ if it isn't sure, it asks. It flagged 70% of its own wrong or made-up details
→ plain code does the sums, not AI
→ the invoice always says "draft", and nothing is sent

The test voices are computer-made, which are easier than real ones. Every mistake is listed in the repo.

Try it: https://jigar48.github.io/saydone/
Code, test notes and reports: https://github.com/jigar48/saydone

If your team loses evenings to paperwork, I'd be glad to talk.

#AI #SpeechRecognition #Privacy #TypeScript #OpenSource
