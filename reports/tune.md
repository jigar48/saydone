# Tuning set

70 notes, 45 minutes of computer-made speech. 4 cores, Intel(R) Xeon(R) Processor @ 2.10GHz, Chromium 159.0.8154.112.

- Words heard right: **93.2%** (word error rate 6.8%, 6950 words)
- Time per note: **6.6 s** in the middle, 9.9 s at most, for notes of 38 s on average. Loading the models took 14.3 s. Three browsers shared the computer for this run, so these times are slower than normal use. The final test shows normal times.

| Field | Said in the notes | Correct | Wrong | Missed | Invented | Wrong or invented, but flagged “please check” | Correct, flagged anyway |
|---|---|---|---|---|---|---|---|
| Customer | 65 | 36 (55%) | 25 | 4 | 0 | 25 of 25 | 27 of 36 |
| Place | 67 | 35 (52%) | 21 | 11 | 0 | 21 of 21 | 22 of 35 |
| Date | 61 | 56 (92%) | 0 | 5 | 1 | 0 of 1 | 0 of 56 |
| Hours | 55 | 51 (93%) | 1 | 3 | 0 | 0 of 1 | 4 of 51 |
| Work done | 179 | 148 (83%) | 0 | 31 | 17 | 3 of 17 | 25 of 148 |
| Problems found | 111 | 92 (83%) | 0 | 19 | 19 | 2 of 19 | 5 of 92 |
| Parts used | 77 | 61 (79%) | 0 | 16 | 16 | 6 of 16 | 4 of 61 |
| Part quantity | 65 | 46 (71%) | 1 | 18 | 0 | 0 of 1 | 0 of 46 |
| Part price | 63 | 47 (75%) | 5 | 11 | 13 | 3 of 18 | 10 of 47 |
| Task | 116 | 95 (82%) | 0 | 21 | 16 | 3 of 16 | 5 of 95 |
| Task: who | 103 | 68 (66%) | 10 | 25 | 1 | 8 of 11 | 9 of 68 |
| Task: by when | 91 | 62 (68%) | 4 | 25 | 0 | 0 of 4 | 0 of 62 |
| Price per hour | 36 | 32 (89%) | 0 | 4 | 0 | 0 of 0 | 4 of 32 |
| Fixed price | 16 | 11 (69%) | 1 | 4 | 0 | 0 of 1 | 1 of 11 |
| Other charges | 13 | 12 (92%) | 0 | 1 | 1 | 0 of 1 | 0 of 12 |
| Tax rate | 11 | 9 (82%) | 0 | 2 | 0 | 0 of 0 | 2 of 9 |
| Currency | 59 | 57 (97%) | 0 | 2 | 1 | 0 of 1 | 0 of 57 |
| **All fields** | 1188 | 918 (77%) | 68 | 202 | 85 | 71 of 153 | 118 of 918 |
| Invoice total | 56 | 34 (61%) | 18 | 4 | 0 | 0 of 18 | 0 of 34 |

| Kind of note | Notes | Word error rate | Correct | Wrong | Missed | Invented |
|---|---|---|---|---|---|---|
| Clear speech | 7 | 2.6% | 116 of 126 (92%) | 4 | 6 | 4 |
| Background noise | 7 | 7.9% | 104 of 144 (72%) | 7 | 33 | 9 |
| Accents | 7 | 8.3% | 110 of 142 (77%) | 7 | 25 | 12 |
| Fast talking | 7 | 18.3% | 87 of 149 (58%) | 11 | 51 | 20 |
| Pauses and “um” | 7 | 9.6% | 91 of 111 (82%) | 8 | 12 | 9 |
| Corrections | 7 | 6.2% | 79 of 116 (68%) | 15 | 22 | 10 |
| Details left out | 7 | 2.7% | 48 of 63 (76%) | 1 | 14 | 9 |
| Several jobs | 7 | 4.7% | 156 of 188 (83%) | 7 | 25 | 8 |
| Similar-sounding numbers | 7 | 4.1% | 127 of 149 (85%) | 8 | 14 | 3 |
| Nothing useful | 7 | 3.2% | 0 of 0 | 0 | 0 | 1 |

## Every invented detail

“Invented” means the paper shows something the note did not say in that place. Often the words were spoken but put under the wrong heading, or a misheard part name is counted once as missed and once as invented.

- clear-01, Problems found: “Flu: it's rusted right round the collar”
- clear-01, Task: “The flu wants looking at before next winter”
- clear-06, Problems found: “The fire stopping isn't”
- clear-07, Problems found: “I noticed the dryer vent isn't hooked up to anything, it's just blowing lint inside the wall”
- noise-01, Task: “Book the scouting for February” (flagged)
- noise-02, Work done: “Kitchen sink was backing up into the dishwasher”
- noise-02, Parts used: “Track”
- noise-02, Part price: “14”
- noise-03, Task: “Gareth has to choose the Gout colour this weekend”
- noise-04, Problems found: “Tideway: it was hanging off the ceiling”
- noise-06, Task: “Could the office get a locksnip out this week, please”
- noise-07, Work done: “Cut the hole for the hog”
- noise-07, Parts used: “Wall units” (flagged)
- accent-01, Work done: “Changed five of the down lights at seven pounds each”
- accent-01, Problems found: “The emaggency light over the back door failed its test”
- accent-01, Parts used: “Emaggency light” (flagged)
- accent-01, Part price: “7”
- accent-02, Parts used: “Pain”
- accent-02, Part price: “32”
- accent-03, Work done: “Charge a forty pound callout and then thirty six pounds an hour” (flagged)
- accent-03, Problems found: “Check: it has stopped spinning”
- accent-03, Parts used: “Floor”
- accent-03, Part price: “0.6”
- accent-06, Parts used: “Antisnap” (flagged)
- accent-06, Part price: “45” (flagged)
- fast-02, Parts used: “NIner's” (flagged)
- fast-02, Part price: “58”
- fast-02, Other charges: “Must fees 9”
- fast-03, Task: “Come back and finish these side next Thursday”
- fast-04, Work done: “Hung broom door”
- fast-04, Work done: “Mounted the tilly”
- fast-04, Parts used: “Bracket forelli” (flagged)
- fast-04, Parts used: “Squeaky stair”
- fast-04, Parts used: “Shelves”
- fast-04, Part price: “24”
- fast-04, Part price: “1”
- fast-05, Work done: “Measured the roar facing”
- fast-05, Problems found: “Bars at eighteen inches in the north footing and the drawings say twelve, so that's a fail”
- fast-05, Task: “Contractor, Bolton Baker has to fix the bub bar before the poor on Friday, no exceptions” (flagged)
- fast-06, Parts used: “Buffy”
- fast-06, Parts used: “Buffy”
- fast-06, Part price: “32”
- fast-06, Part price: “64”
- fast-07, Work done: “That's the Sutons did it yesterday outdoors supplied to the Milkenhed” (flagged)
- fast-07, Task: “KO before a forgetting Glebyarm” (flagged)
- pauses-01, Task: “It's going to freeze if it gets cold”
- pauses-02, Problems found: “Its you know it's slippy” (flagged)
- pauses-03, Work done: “Five treated boards”
- pauses-03, Problems found: “The handrel's still wobbly didn't”
- pauses-04, Problems found: “Window: it's not safe that”
- pauses-06, Work done: “Did the pool at Marguerite Sloan'” (flagged)
- pauses-06, Work done: “Put in Four pounds of shock”
- pauses-07, Work done: “Properly rotten put my scraper straight through it”
- pauses-07, Problems found: “The paint was” (flagged)
- corrections-01, Parts used: “Weight”
- corrections-01, Part price: “47”
- corrections-03, Work done: “Supplied the wall controls at twenty two dollars each, three of them”
- corrections-04, Problems found: “The hedge has got box moth in the, not box moth”
- corrections-04, Parts used: “Trays”
- corrections-04, Part price: “4”
- corrections-05, Problems found: “The ground floor blockwork”
- corrections-05, Task: “Site visit this morningQeyside Landing for Alder and Finch developments”
- corrections-05, Task: “It's Calum who's doing it by next Wednesday”
- corrections-06, Problems found: “Order: that's not right”
- missing-01, Task: “The office will have it”
- missing-04, Problems found: “It's all through the rose' bed”
- missing-04, Parts used: “Wheat killer” (flagged)
- missing-05, Problems found: “I was gonna do the mailbox too, but it started pouring”
- missing-06, Date: “2026-09-17”
- missing-06, Problems found: “It's what's on the drawings”
- missing-06, Problems found: “The foreman wasn't about”
- missing-06, Task: “Could be the week after he didn't know”
- missing-07, Work done: “Did the lady with the three cats this afternoon”
- several-01, Work done: “Rotted it through”
- several-01, Problems found: “Her stock coop was weeping”
- several-02, Task: “They'll need to buy some”
- several-05, Task: “His sensor will be going off all night”
- several-06, Work done: “Ered the front lawn”
- several-06, Work done: “Benny hit one with the mower”
- several-07, Task: “Remember that one”
- several-07, Task: who: “Rowan Tree vets” (flagged)
- numbers-01, Parts used: “Bag”
- numbers-01, Part price: “14”
- numbers-06, Task: “Drop one off on Friday”
- nothing-02, Currency: “USD”

## Every wrong detail

- clear-04, Place: said “Flat 6”, shown “Flat 6, Large House” (flagged)
- clear-05, Customer: said “The Fairbrothers”, shown “Fare Brothers” (flagged)
- clear-06, Customer: said “Brackendale Homes”, shown “Brackndale Homes” (flagged)
- clear-06, Place: said “Plot 9”, shown “Plot 9, Hollands Wharf” (flagged)
- noise-02, Customer: said “Rosalind Teague”, shown “Rosen and Te” (flagged)
- noise-04, Place: said “11B Marlowe Terrace”, shown “11 Be Marlow Terrace” (flagged)
- noise-05, Place: said “Cedar Flats feed store”, shown “Ceder Flatstet store” (flagged)
- noise-05, Task: who: said “Lonnie”, shown “Mommy” (flagged)
- noise-06, Customer: said “Mrs Olufemi”, shown “Mrs Ollivefan” (flagged)
- noise-06, Place: said “17 Bramble Court”, shown “17 Ramble Court” (flagged)
- noise-07, Customer: said “Priya Wadsworth”, shown “Payer Wadsworth” (flagged)
- accent-01, Place: said “63 Station Parade”, shown “6 Day Three Station Parade” (flagged)
- accent-01, Task: who: said “Francesca”, shown “Fra Niska” (flagged)
- accent-03, Customer: said “Mr Sandhu”, shown “Mr Sandy” (flagged)
- accent-03, Place: said “104 Vicarage Road”, shown “104 Vicarage” (flagged)
- accent-03, Task: who: said “Mr Sandhu”, shown “Rad” (flagged)
- accent-06, Customer: said “Mr Cadwallader”, shown “Mr Cadwaid” (flagged)
- accent-06, Place: said “9 Chapel Bank”, shown “Chapel bank” (flagged)
- fast-01, Place: said “31 Dovecote Avenue”, shown “31 Duff Code Avenue” (flagged)
- fast-02, Customer: said “Gus Lindqvist”, shown “Gus Lynfist” (flagged)
- fast-02, Place: said “702 Pinecrest Court”, shown “702 Pinkers Court” (flagged)
- fast-02, Task: who: said “Gus”, shown “Blower” (flagged)
- fast-03, Customer: said “Merrivale Hotel”, shown “Merrill Hotel” (flagged)
- fast-04, Place: said “58 Tollgate Road”, shown “58 Tolgate Road” (flagged)
- fast-05, Customer: said “Carrow County”, shown “Carroll County” (flagged)
- fast-05, Place: said “Westbrook Library extension”, shown “Westborg Library Extension” (flagged)
- fast-06, Customer: said “Mrs Appleyard”, shown “Mrs Appleaud” (flagged)
- fast-06, Task: who: said “Mrs Appleyard”, shown “Mrs Applard” (flagged)
- fast-07, Customer: said “The Suttons”, shown “Sutons” (flagged)
- pauses-01, Customer: said “Mrs Threadgold”, shown “Mrs Threredgold” (flagged)
- pauses-02, Customer: said “Dorothy Blenkinsop”, shown “Dorothy Blenkenssp” (flagged)
- pauses-03, Customer: said “The Vandermeers”, shown “Vanermers” (flagged)
- pauses-03, Task: who: said “Mrs Vandermeer”, shown “Mrs Vanermeere” (flagged)
- pauses-04, Place: said “Furlong Lane”, shown “Main Hall” (flagged)
- pauses-05, Customer: said “Lanternfish Prints”, shown “Customers Lannvish prints” (flagged)
- pauses-06, Place: said “2204 Heron Way”, shown “2204 Harn Way” (flagged)
- pauses-07, Place: said “33 Barleycorn Street”, shown “33 Bara Corn Street” (flagged)
- corrections-01, Part price: said “47”, shown “52”
- corrections-02, Customer: said “Tamsin Reeve”, shown “sister Tamin” (flagged)
- corrections-02, Task: by when: said “2026-03-17”, shown “2026-03-16”
- corrections-03, Place: said “1160 Larkspur Avenue”, shown “1160 Larksbor Avenue” (flagged)
- corrections-03, Task: who: said “me”, shown “Jordan”
- corrections-04, Place: said “30 Millpond Way”, shown “8 Millpond Way” (flagged)
- corrections-04, Hours: said “3.5”, shown “1”
- corrections-05, Task: by when: said “2026-07-23”, shown “2026-07-29”
- corrections-06, Place: said “470 Basswood Drive”, shown “417 Basswood Drive” (flagged)
- corrections-06, Task: who: said “the store”, shown “Me”
- corrections-07, Customer: said “Colette Marsden”, shown “Colette Maron” (flagged)
- corrections-07, Part quantity: said “4”, shown “5”
- corrections-07, Part price: said “30”, shown “5”
- corrections-07, Task: who: said “Colette Marsden”, shown “Yard” (flagged)
- corrections-07, Task: by when: said “in the new year”, shown “after christmas”
- missing-03, Place: said “County Road 9”, shown “County Road” (flagged)
- several-01, Customer: said “The Crooked Heron”, shown “Mrs Kettlewell” (flagged)
- several-02, Customer: said “The Oyelaran family”, shown “Oilarn Families” (flagged)
- several-02, Fixed price: said “24”, shown “30”
- several-05, Customer: said “Saint Brannock's Nursery”, shown “St Branock's Nursery” (flagged)
- several-05, Place: said “71 Laburnum Road”, shown “71 Laburnham Road” (flagged)
- several-06, Part price: said “36”, shown “30” (flagged)
- several-07, Customer: said “Mr and Mrs Pargeter”, shown “Mr and Mrs Pargetter” (flagged)
- numbers-02, Customer: said “Roxanne Pettibone”, shown “Rocks and Pettyibone” (flagged)
- numbers-02, Place: said “1990 Sixteenth Street”, shown “1990 Sixteen Street” (flagged)
- numbers-02, Part price: said “19.99”, shown “19.99” (flagged)
- numbers-03, Customer: said “Mr Gilchrist”, shown “Mr Gil Christ” (flagged)
- numbers-04, Customer: said “Swiftwater Couriers”, shown “Swiftwater Criers” (flagged)
- numbers-06, Part price: said “1.15”, shown “1.15”
- numbers-07, Task: who: said “Mr Wetherby”, shown “Mr Weatherby”
- numbers-07, Task: by when: said “before I get there”, shown “before get there”
