# Final test

110 notes, 61 minutes of computer-made speech. 4 cores, Intel(R) Xeon(R) Processor @ 2.10GHz, Chromium 159.0.8154.112.

- Words heard right: **89.7%** (word error rate 10.3%, 9777 words)
- Time per note: **1.5 s** in the middle, 2.8 s at most, for notes of 33 s on average. Loading the models took 7.6 s.

| Field | Said in the notes | Correct | Wrong | Missed | Invented | Wrong or invented, but flagged “please check” | Correct, flagged anyway |
|---|---|---|---|---|---|---|---|
| Customer | 104 | 32 (31%) | 54 | 18 | 0 | 50 of 54 | 26 of 32 |
| Place | 98 | 40 (41%) | 21 | 37 | 2 | 23 of 23 | 28 of 40 |
| Date | 79 | 57 (72%) | 2 | 20 | 5 | 0 of 7 | 0 of 57 |
| Hours | 94 | 60 (64%) | 15 | 19 | 1 | 9 of 16 | 13 of 60 |
| Work done | 253 | 190 (75%) | 0 | 63 | 32 | 8 of 32 | 25 of 190 |
| Problems found | 159 | 115 (72%) | 0 | 44 | 36 | 9 of 36 | 17 of 115 |
| Parts used | 87 | 49 (56%) | 0 | 38 | 37 | 6 of 37 | 6 of 49 |
| Part quantity | 68 | 36 (53%) | 2 | 30 | 3 | 2 of 5 | 3 of 36 |
| Part price | 70 | 36 (51%) | 5 | 29 | 34 | 12 of 39 | 18 of 36 |
| Task | 157 | 110 (70%) | 0 | 47 | 42 | 9 of 42 | 14 of 110 |
| Task: who | 150 | 62 (41%) | 26 | 62 | 0 | 20 of 26 | 12 of 62 |
| Task: by when | 112 | 55 (49%) | 11 | 46 | 1 | 0 of 12 | 0 of 55 |
| Price per hour | 50 | 32 (64%) | 2 | 16 | 2 | 1 of 4 | 10 of 32 |
| Fixed price | 30 | 14 (47%) | 2 | 14 | 0 | 1 of 2 | 4 of 14 |
| Other charges | 20 | 12 (60%) | 0 | 8 | 0 | 0 of 0 | 0 of 12 |
| Tax rate | 10 | 6 (60%) | 0 | 4 | 0 | 0 of 0 | 0 of 6 |
| Currency | 86 | 73 (85%) | 0 | 13 | 3 | 0 of 3 | 0 of 73 |
| **All fields** | 1627 | 979 (60%) | 140 | 508 | 198 | 150 of 338 | 176 of 979 |
| Invoice total | 87 | 30 (34%) | 41 | 16 | 3 | 0 of 44 | 0 of 30 |

| Kind of note | Notes | Word error rate | Correct | Wrong | Missed | Invented |
|---|---|---|---|---|---|---|
| Clear speech | 11 | 7.5% | 124 of 171 (73%) | 12 | 35 | 11 |
| Background noise | 11 | 16.5% | 100 of 182 (55%) | 19 | 63 | 20 |
| Accents | 11 | 8.4% | 144 of 181 (80%) | 12 | 25 | 15 |
| Fast talking | 11 | 19.5% | 98 of 197 (50%) | 10 | 89 | 28 |
| Pauses and “um” | 11 | 16.6% | 102 of 157 (65%) | 20 | 35 | 10 |
| Corrections | 11 | 8.9% | 91 of 156 (58%) | 26 | 39 | 28 |
| Details left out | 11 | 4.0% | 42 of 94 (45%) | 4 | 48 | 7 |
| Several jobs | 11 | 8.1% | 129 of 273 (47%) | 22 | 122 | 44 |
| Similar-sounding numbers | 11 | 6.8% | 149 of 216 (69%) | 15 | 52 | 19 |
| Nothing useful | 11 | 4.8% | 0 of 0 | 0 | 0 | 16 |

## Every invented detail

“Invented” means the paper shows something the note did not say in that place. Often the words were spoken but put under the wrong heading, or a misheard part name is counted once as missed and once as invented.

- clear-02, Task: “Bring a new bottle on Monday”
- clear-04, Parts used: “Bug” (flagged)
- clear-05, Task: “Visit to Mr Pemberton this morning, quarter past eight until nine” (flagged)
- clear-07, Task: “Somebody will trip”
- clear-07, Task: “Landlord says he'll get his tiller onto it”
- clear-08, Problems found: “She'd looked herself out the poor woman standing in her slippers, with a bug of messages”
- clear-08, Task: “Drop those over”
- clear-10, Parts used: “Part”
- clear-10, Part price: “19” (flagged)
- clear-11, Problems found: “That was yesterday got there half past three once the kids had gone”
- clear-11, Problems found: “The caretaker Mr Yates” (flagged)
- noise-02, Part quantity: “1”
- noise-03, Parts used: “Putly” (flagged)
- noise-03, Part price: “165” (flagged)
- noise-03, Task: “Oing the Ti cloud in use tomorrow for plus” (flagged)
- noise-04, Date: “2026-03-12”
- noise-04, Work done: “Stripped”
- noise-04, Work done: “Went through four bottles of degreaser”
- noise-04, Problems found: “The seal on the walking fridge is split”
- noise-05, Work done: “Quoted her fix”
- noise-07, Work done: “Chopped it” (flagged)
- noise-07, Problems found: “The pump's making a grinding noise”
- noise-07, Task: “Email that to him this evening”
- noise-08, Problems found: “Wall tres are at the wrong spaces on the west side”
- noise-08, Task: “The brick layers have until the end of the week to put the tres right”
- noise-09, Task: “Run the cut through to make”
- noise-10, Work done: “Granted the shower traces around”
- noise-10, Problems found: “Whoever said it didn't bed it right”
- noise-11, Parts used: “Boxes”
- noise-11, Part price: “51”
- noise-11, Task: “My brother Curtis is doing the baseboard Saturday morning before they open up again”
- accent-01, Task: “Please send him one”
- accent-02, Problems found: “One of the screws is after coming out”
- accent-03, Problems found: “Dare Oven keeps trowing de Breaker at four in de morning, not good for a baker” (flagged)
- accent-04, Problems found: “I don't trust it”
- accent-04, Parts used: “Fence”
- accent-04, Part price: “7.3” (flagged)
- accent-04, Part price: “23”
- accent-08, Work done: “Did a few bits for him Tuesday”
- accent-09, Problems found: “The roll is underneath a wand as well”
- accent-09, Parts used: “Broken glass”
- accent-09, Part price: “230” (flagged)
- accent-10, Parts used: “Report”
- accent-10, Part price: “175”
- accent-11, Work done: “His printer would not talk to the network since they changed the router” (flagged)
- accent-11, Problems found: “That is a real problem in tax season”
- fast-02, Problems found: “I saw that St Finbar's Parish Center down after of the confirmation do, it was in bits” (flagged)
- fast-02, Problems found: “Were a yesterday, not today” (flagged)
- fast-02, Parts used: “Skin”
- fast-02, Part price: “16” (flagged)
- fast-02, Task: “A Nolins, getting a fella to fix the dishwher” (flagged)
- fast-03, Problems found: “Her attic insulations all went over in the corner” (flagged)
- fast-03, Task: “She's calling her rumor today” (flagged)
- fast-04, Parts used: “Pair”
- fast-04, Part price: “11”
- fast-05, Work done: “Did the Tet time call five till half past” (flagged)
- fast-06, Work done: “Jors a Gooden fence for Applegarth's Duckcooat farm finished off today” (flagged)
- fast-06, Problems found: “This I gate, it won't shut”
- fast-06, Parts used: “Old fence burnt”
- fast-06, Part price: “26”
- fast-07, Date: “2026-09-21”
- fast-09, Work done: “Knocked over yesterday”
- fast-09, Problems found: “Some's been at the cabling” (flagged)
- fast-09, Problems found: “There's a two conduit on the north side”
- fast-09, Parts used: “Full service”
- fast-09, Part price: “220”
- fast-09, Task: by when: “when's going to get someone in to trim”
- fast-10, Parts used: “Rest sweeping”
- fast-10, Parts used: “Killing”
- fast-10, Part price: “55” (flagged)
- fast-10, Part price: “6”
- fast-10, Task: “The birds will be straight back”
- fast-10, Task: “You wants me to fit a new cow”
- fast-11, Task: “Management has to replace those two detecters tomorrow that's code”
- pauses-01, Work done: “Put in a new arm”
- pauses-01, Parts used: “Arm”
- pauses-02, Work done: “Did though the kitchen” (flagged)
- pauses-03, Problems found: “There's AM a wall down at the back”
- pauses-04, Work done: “Yesterday I hung six”
- pauses-04, Task: “Tell that the Land law” (flagged)
- pauses-05, Place: “GP surgery” (flagged)
- pauses-06, Problems found: “The wood screws”
- pauses-07, Work done: “Turned new ones”
- pauses-09, Part quantity: “1” (flagged)
- corrections-01, Parts used: “Cistin new cyin” (flagged)
- corrections-01, Part price: “79”
- corrections-01, Task: “Make it Wednesday”
- corrections-02, Work done: “Replaced the porch light”
- corrections-02, Parts used: “Counter”
- corrections-02, Part price: “6”
- corrections-02, Task: “Lewis will do it still Friday”
- corrections-03, Date: “2026-03-14”
- corrections-04, Parts used: “Roles”
- corrections-04, Part price: “11”
- corrections-04, Task: “Rather Colin Will”
- corrections-05, Problems found: “The tap that taps washer was fifty pet Right going back a bit” (flagged)
- corrections-05, Problems found: “Tap: it wasn't the kitchen tap, it was the bathroom one”
- corrections-05, Parts used: “Shelves”
- corrections-06, Parts used: “Porch”
- corrections-06, Part price: “36”
- corrections-07, Work done: “It ended up a full hour” (flagged)
- corrections-08, Problems found: “The south's not up yet”
- corrections-08, Parts used: “Leave”
- corrections-08, Part price: “150” (flagged)
- corrections-09, Problems found: “The back door took forever”
- corrections-09, Problems found: “Come wrong that's only residential”
- corrections-10, Parts used: “Blow”
- corrections-11, Work done: “Popped out to feed the meter”
- corrections-11, Problems found: “Their rooter is on its last legs”
- corrections-11, Parts used: “Ticket”
- corrections-11, Part price: “8.4”
- corrections-11, Task: “Someone should replace the rooter soon”
- missing-05, Problems found: “Somebody's left a pusher on the second landing again, blocking the way, and one of the residents Mr Loom' Was having a write go at me about it” (flagged)
- missing-06, Task: “That'll hold for a while” (flagged)
- missing-06, Task: “Insurance is supposed to cover it”
- missing-09, Parts used: “Nothing”
- missing-09, Part price: “0.7” (flagged)
- missing-10, Task: “That isn't going to make it through a hard freeze”
- missing-11, Date: “2026-11-07”
- several-01, Part quantity: “1”
- several-01, Task: “Go back and replace it on Monday”
- several-02, Parts used: “Bathrooms”
- several-02, Parts used: “Windows”
- several-02, Part price: “90” (flagged)
- several-02, Part price: “60”
- several-02, Task: “Bring some next Thursday”
- several-03, Work done: “Washed her hair”
- several-03, Work done: “Tidied the kitchen”
- several-03, Problems found: “The pham line is dead in Mrs Custigans”
- several-03, Problems found: “She can't press her alarm that's serious now”
- several-03, Task: “Ring the phone company first thing tomorrow”
- several-04, Work done: “Reterminated”
- several-04, Problems found: “Ironbark's extension leads are shocking”
- several-05, Work done: “Planted three laveers”
- several-05, Work done: “Mow the green” (flagged)
- several-05, Work done: “Spiked it”
- several-05, Work done: “Topped dressed it with six bags of sand”
- several-05, Parts used: “Laveers”
- several-05, Part price: “4” (flagged)
- several-05, Task: “The mower at the club needs a new blade”
- several-05, Task: “Order that blade tonight”
- several-05, Price per hour: “22”
- several-06, Work done: “Fixed her mailbox post, half an hour”
- several-06, Task: “Yolanda will paint the post on her own”
- several-07, Work done: “Checked the fire dos”
- several-07, Task: “Two inspections back to back today”
- several-07, Task: “The fan Dooji needs to sort that dart today” (flagged)
- several-09, Problems found: “There I touched up the ceiling where the water had come through, two hours”
- several-09, Problems found: “That ceiling leak is still active”
- several-09, Parts used: “Stain blocker”
- several-09, Part price: “14”
- several-09, Task: “Harlan has to call his upstairs tenant about it tonight”
- several-10, Work done: “Baited behind the fridges”
- several-10, Work done: “Dusted the wall cavities”
- several-10, Problems found: “The motel's grease bins are overflowing, which doesn't help one bit”
- several-10, Parts used: “Nest”
- several-10, Part price: “135”
- several-10, Task: “Their cook Shane has to empty the grease bins every night”
- several-10, Price per hour: “85”
- several-11, Parts used: “Bishops way France” (flagged)
- several-11, Part price: “15”
- several-11, Task: “Wants his face is washing”
- several-11, Task: “Do the facias in January” (flagged)
- numbers-02, Work done: “Put in a pressure regulator”
- numbers-02, Task: “It ought to be sixty at the most”
- numbers-03, Task: “Plant those in October”
- numbers-04, Parts used: “Bods”
- numbers-04, Part price: “16”
- numbers-04, Task: “I've got to replace”
- numbers-05, Parts used: “Afternoon”
- numbers-05, Part price: “1.19” (flagged)
- numbers-06, Parts used: “Run”
- numbers-06, Part price: “880”
- numbers-07, Parts used: “Pay last month's”
- numbers-07, Part price: “60”
- numbers-08, Work done: “Fixed forty foot of gutta with thirteen new clips at ninety cent a path”
- numbers-08, Problems found: “The scaffold comes down on the thirteenth Victu” (flagged)
- numbers-08, Task: “There's a crack in the chimney put about fifty milung you'd want to watch that” (flagged)
- numbers-10, Problems found: “Which fails”
- numbers-11, Parts used: “Damp man” (flagged)
- numbers-11, Part price: “50”
- numbers-11, Task: “Back on Thursday for the glass”
- nothing-05, Work done: “He took his legs clean away, three, one up with ten minutes to go”
- nothing-05, Problems found: “He says it's never a penalty”
- nothing-05, Parts used: “Pie”
- nothing-05, Part price: “17”
- nothing-05, Currency: “GBP”
- nothing-09, Work done: “Uncred” (flagged)
- nothing-09, Parts used: “Phones recording” (flagged)
- nothing-09, Part price: “26”
- nothing-09, Currency: “USD”
- nothing-11, Place: “nineteenth Gate” (flagged)
- nothing-11, Date: “2026-11-19”
- nothing-11, Hours: “1”
- nothing-11, Parts used: “Food”
- nothing-11, Part price: “40”
- nothing-11, Task: “Ask Maureen next door if she'll feed the cat, two pouches a day”
- nothing-11, Currency: “GBP”

## Every wrong detail

- clear-04, Customer: said “Banksia Gardens”, shown “Boody” (flagged)
- clear-04, Place: said “Banksia Gardens”, shown “Banksia Gardens” (flagged)
- clear-05, Date: said “2026-04-15”, shown “2026-04-13”
- clear-06, Customer: said “Halvorsen”, shown “Haverson” (flagged)
- clear-06, Task: by when: said “before the pour”, shown “2026-05-13”
- clear-08, Customer: said “Mrs Geraghty”, shown “Mrs Jay Over” (flagged)
- clear-08, Fixed price: said “90”, shown “38” (flagged)
- clear-09, Customer: said “Theo and Marg Kostas”, shown “Theo and Mar Costs” (flagged)
- clear-09, Place: said “11 Lorikeet Drive”, shown “11 Loraep Drive” (flagged)
- clear-10, Place: said “Apartment 4B”, shown “Denise Akafer Apartment” (flagged)
- clear-10, Task: who: said “Denise Okafor”, shown “Took” (flagged)
- clear-11, Customer: said “Saint Bride's Primary”, shown “Stain” (flagged)
- noise-01, Customer: said “Kath Rowntree”, shown “Path Rom Tree” (flagged)
- noise-01, Part price: said “4.5”, shown “5.5”
- noise-01, Price per hour: said “38”, shown “8”
- noise-02, Place: said “Commerce Street”, shown “Kama Street” (flagged)
- noise-03, Customer: said “Tom Lacey”, shown “Tom Lace”
- noise-03, Place: said “Ballyroe Farm”, shown “Ballow Farm” (flagged)
- noise-05, Customer: said “Mrs Vandenberg”, shown “Mrs Bondenberg” (flagged)
- noise-05, Place: said “203 Ridgeway Road”, shown “203 Ridgeway Row” (flagged)
- noise-05, Task: who: said “Mrs Vandenberg”, shown “Tip” (flagged)
- noise-06, Customer: said “Harbour Lane Nursery”, shown “Nursery” (flagged)
- noise-06, Task: by when: said “before their inspection”, shown “before the inspection”
- noise-07, Customer: said “Castellano”, shown “Castleana” (flagged)
- noise-08, Customer: said “Thornbury Mews”, shown “News Development” (flagged)
- noise-08, Task: who: said “Imran”, shown “Batson Man” (flagged)
- noise-09, Customer: said “Pacific Fresh Seafoods”, shown “Fish Shop” (flagged)
- noise-09, Place: said “16 Wharf Street”, shown “16 Wat Street” (flagged)
- noise-10, Task: who: said “Fintan”, shown “Finton” (flagged)
- noise-11, Hours: said “18”, shown “9” (flagged)
- noise-11, Task: who: said “Curtis”, shown “Baseboards”
- accent-01, Customer: said “Mr Desai”, shown “Mr Disy” (flagged)
- accent-02, Customer: said “Nora Quilligan”, shown “Nora Qilligan” (flagged)
- accent-02, Task: who: said “Declan”, shown “Decklland” (flagged)
- accent-03, Customer: said “Golden Crumb”, shown “Bakery Golden Crumb” (flagged)
- accent-03, Hours: said “1.75”, shown “1” (flagged)
- accent-06, Customer: said “Oriel Bookshop”, shown “Oriel” (flagged)
- accent-06, Place: said “Oriel Bookshop”, shown “Key Lane” (flagged)
- accent-07, Task: who: said “the school”, shown “Skull” (flagged)
- accent-08, Customer: said “Reverend Achebe”, shown “Reverend Ake”
- accent-08, Hours: said “3”, shown “1” (flagged)
- accent-09, Place: said “109 Coolabah Crescent”, shown “109 Kulava Crescent” (flagged)
- accent-10, Task: who: said “the caretaker”, shown “Ask”
- fast-02, Customer: said “Saint Finbarr's Parish Centre”, shown “Parish Center” (flagged)
- fast-03, Customer: said “Marcy Villanueva”, shown “Mari Villenuva” (flagged)
- fast-03, Part price: said “18”, shown “24” (flagged)
- fast-04, Place: said “Bligh Street”, shown “Untomblick Street” (flagged)
- fast-07, Customer: said “Ollie Brandt”, shown “Timrek Til” (flagged)
- fast-07, Task: who: said “Ollie Brandt”, shown “Sook” (flagged)
- fast-08, Customer: said “Clonard Credit Union”, shown “Conard Credit Union” (flagged)
- fast-09, Customer: said “Gwen Papadakis”, shown “Gen Paddaki'” (flagged)
- fast-10, Customer: said “Mr Fothergill”, shown “Mr Fugle” (flagged)
- fast-10, Hours: said “1.5”, shown “0.667” (flagged)
- pauses-01, Customer: said “Mrs Adeyemi”, shown “Mrs Dame” (flagged)
- pauses-01, Place: said “9 Weavers Court”, shown “9A Weavers's Court” (flagged)
- pauses-02, Task: who: said “the Lindqvists”, shown “Until” (flagged)
- pauses-03, Place: said “Knockbeg House”, shown “Nock Big House” (flagged)
- pauses-03, Task: who: said “Mr Tierney”, shown “Heel” (flagged)
- pauses-04, Customer: said “Nguyen's Hardware”, shown “Newian” (flagged)
- pauses-04, Place: said “45 Bourke Lane”, shown “5 Burk Lane” (flagged)
- pauses-04, Part price: said “32”, shown “32.32”
- pauses-05, Customer: said “Mr Kowalski”, shown “Mr Kowolski” (flagged)
- pauses-06, Customer: said “Mount Olive Chapel”, shown “Pastorwite's Church” (flagged)
- pauses-06, Hours: said “2.5”, shown “1”
- pauses-07, Customer: said “Kinnaird”, shown “Kineyards” (flagged)
- pauses-07, Task: who: said “Mrs Kinnaird”, shown “Mrs Kinard” (flagged)
- pauses-08, Task: who: said “Dolan's”, shown “Kurge” (flagged)
- pauses-09, Customer: said “Leanne Baxter”, shown “Line Lianne” (flagged)
- pauses-09, Hours: said “1.5”, shown “0.5”
- pauses-10, Customer: said “Doctor Imogen Vale”, shown “Dr Imogen Vales” (flagged)
- pauses-10, Task: who: said “Kev”, shown “Keb” (flagged)
- pauses-11, Place: said “3 Glebe Park”, shown “3 Gleed Park” (flagged)
- pauses-11, Task: who: said “Mossie”, shown “Me”
- corrections-01, Customer: said “Mrs Yelland”, shown “Mrs Furrow” (flagged)
- corrections-01, Hours: said “2”, shown “3”
- corrections-01, Task: by when: said “2026-02-04”, shown “2026-02-03”
- corrections-02, Customer: said “Corby Dental”, shown “C Corby Dental” (flagged)
- corrections-02, Task: who: said “Luis”, shown “Terrence” (flagged)
- corrections-03, Task: who: said “Sheila”, shown “Me”
- corrections-03, Task: by when: said “2026-03-21”, shown “2026-03-20”
- corrections-03, Price per hour: said “16.5”, shown “1650” (flagged)
- corrections-04, Place: said “29 Bandicoot Street”, shown “Colin Pet Bandicon Street” (flagged)
- corrections-04, Hours: said “5”, shown “1” (flagged)
- corrections-04, Task: who: said “Colin”, shown “Me”
- corrections-05, Customer: said “Mr Bashir”, shown “Mr Bashia Flock” (flagged)
- corrections-05, Place: said “Flat 11”, shown “11 Sal House” (flagged)
- corrections-05, Date: said “2026-05-12”, shown “2026-05-08”
- corrections-06, Task: who: said “Wyatt”, shown “Me”
- corrections-07, Customer: said “Mrs Ingleby”, shown “Mrs Inngglebby” (flagged)
- corrections-07, Hours: said “1”, shown “0.75”
- corrections-07, Task: by when: said “2026-07-23”, shown “2026-07-21”
- corrections-08, Customer: said “Breffni Builders”, shown “Brefney builders” (flagged)
- corrections-08, Task: by when: said “2026-08-19”, shown “2026-08-18”
- corrections-09, Customer: said “Tilly's Pet Grooming”, shown “Tilly”
- corrections-09, Part price: said “2.5”, shown “250”
- corrections-09, Task: by when: said “2026-09-14”, shown “2026-09-11”
- corrections-10, Part quantity: said “12”, shown “1” (flagged)
- corrections-10, Task: by when: said “2026-10-30”, shown “next week”
- corrections-11, Place: said “Guildhall Yard”, shown “Guild Hall Yard” (flagged)
- missing-03, Task: who: said “Attracta”, shown “The nurse” (flagged)
- missing-05, Customer: said “Bramley Court”, shown “Communal Stayers” (flagged)
- missing-09, Task: by when: said “after shearing”, shown “sometime”
- missing-10, Customer: said “Dunleavy”, shown “Dumlevi” (flagged)
- several-01, Customer: said “Mrs Haverstock”, shown “Mrs Habverstock” (flagged)
- several-01, Customer: said “Bluebell Tea Rooms”, shown “Bluebell” (flagged)
- several-02, Customer: said “Pruitt”, shown “Cherry Hollow” (flagged)
- several-02, Fixed price: said “60”, shown “25”
- several-03, Customer: said “Mossy Devane”, shown “Mussy Divain” (flagged)
- several-03, Hours: said “0.5”, shown “1”
- several-03, Task: who: said “Philomena”, shown “Musk” (flagged)
- several-04, Customer: said “Ironbark Joinery”, shown “Ironbark” (flagged)
- several-04, Place: said “54 Kookaburra Lane”, shown “54 Kookab Bora Lane” (flagged)
- several-05, Customer: said “Wainwright”, shown “Eastfield Bowls Club” (flagged)
- several-06, Customer: said “Gus Lindgren”, shown “Gus Lindren” (flagged)
- several-07, Customer: said “Tolworth Bakery”, shown “Tolworth Bakery Rivet and Con” (flagged)
- several-07, Customer: said “Ravensmoor Library”, shown “Raven Small Library” (flagged)
- several-07, Task: who: said “the roofers”, shown “Rovers” (flagged)
- several-07, Task: by when: said “2026-08-13”, shown “before they start to mor”
- several-08, Task: who: said “Gerry”, shown “Town Cross” (flagged)
- several-09, Customer: said “Grayson”, shown “Grayson nursery” (flagged)
- several-10, Customer: said “Dimitriou”, shown “Blue Gum Motel”
- several-10, Hours: said “0.5”, shown “3”
- several-11, Customer: said “Fairholme Care Home”, shown “Faithum Kfhom” (flagged)
- several-11, Hours: said “5”, shown “0.5” (flagged)
- several-11, Task: who: said “me”, shown “Fehm” (flagged)
- numbers-01, Customer: said “Mrs Thistlewood”, shown “Mrs Thislewood” (flagged)
- numbers-01, Part quantity: said “16”, shown “14”
- numbers-02, Customer: said “Ron Maddox”, shown “Customers Ron Maddox” (flagged)
- numbers-02, Hours: said “1.25”, shown “1” (flagged)
- numbers-04, Customer: said “Mick Trevarthen”, shown “Mick Travothen” (flagged)
- numbers-04, Part price: said “13.5”, shown “1”
- numbers-05, Place: said “40 Fourteen Acre Lane”, shown “4014 Acre Lane” (flagged)
- numbers-06, Place: said “1550 Pine”, shown “Kessler Building” (flagged)
- numbers-06, Hours: said “5.75”, shown “5” (flagged)
- numbers-07, Task: who: said “Marlow and Finch”, shown “Used” (flagged)
- numbers-08, Customer: said “Jarlath Feeney”, shown “Jolla Feeny” (flagged)
- numbers-10, Hours: said “1.5”, shown “0.833” (flagged)
- numbers-11, Place: said “66 Sixpenny Lane”, shown “6 Penny Lane” (flagged)
- numbers-11, Task: who: said “Mrs Ackroyd”, shown “Mrs Acrod” (flagged)
- numbers-11, Task: by when: said “after the fifteenth of January”, shown “2027-01-15”
