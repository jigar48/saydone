# The new test notes, with the old version 1

110 notes, 65 minutes of computer-made speech. 4 cores, Intel(R) Xeon(R) Processor @ 2.10GHz, Chromium 159.0.8154.112.

- Words heard right: **90.0%** (word error rate 10.0%, 9841 words)
- Time per note: **1.5 s** in the middle, 2.3 s at most, for notes of 36 s on average. Loading the models took 7.0 s.

| Field | Said in the notes | Correct | Wrong | Missed | Invented | Wrong or invented, but flagged “please check” | Correct, flagged anyway |
|---|---|---|---|---|---|---|---|
| Customer | 107 | 20 (19%) | 66 | 21 | 2 | 62 of 68 | 17 of 20 |
| Place | 100 | 29 (29%) | 37 | 34 | 1 | 33 of 38 | 22 of 29 |
| Date | 98 | 76 (78%) | 6 | 16 | 2 | 0 of 8 | 0 of 76 |
| Hours | 97 | 62 (64%) | 13 | 22 | 0 | 5 of 13 | 15 of 62 |
| Work done | 238 | 135 (57%) | 0 | 103 | 35 | 7 of 35 | 15 of 135 |
| Problems found | 144 | 104 (72%) | 0 | 40 | 66 | 13 of 66 | 10 of 104 |
| Parts used | 79 | 43 (54%) | 0 | 36 | 41 | 8 of 41 | 3 of 43 |
| Part quantity | 71 | 29 (41%) | 2 | 40 | 0 | 0 of 2 | 5 of 29 |
| Part price | 70 | 27 (39%) | 7 | 36 | 36 | 11 of 43 | 11 of 27 |
| Task | 144 | 103 (72%) | 0 | 41 | 51 | 10 of 51 | 14 of 103 |
| Task: who | 138 | 60 (43%) | 25 | 53 | 1 | 19 of 26 | 13 of 60 |
| Task: by when | 120 | 63 (53%) | 7 | 50 | 0 | 0 of 7 | 0 of 63 |
| Price per hour | 49 | 33 (67%) | 4 | 12 | 1 | 4 of 5 | 9 of 33 |
| Fixed price | 45 | 16 (36%) | 0 | 29 | 3 | 1 of 3 | 6 of 16 |
| Other charges | 15 | 6 (40%) | 0 | 9 | 2 | 0 of 2 | 0 of 6 |
| Tax rate | 15 | 10 (67%) | 1 | 4 | 0 | 0 of 1 | 1 of 10 |
| Currency | 101 | 87 (86%) | 1 | 13 | 1 | 0 of 2 | 0 of 87 |
| **All fields** | 1631 | 903 (55%) | 169 | 559 | 242 | 173 of 411 | 141 of 903 |
| Invoice total | 98 | 29 (30%) | 50 | 19 | 1 | 0 of 51 | 0 of 29 |

| Kind of note | Notes | Word error rate | Correct | Wrong | Missed | Invented |
|---|---|---|---|---|---|---|
| Clear speech | 11 | 6.3% | 116 of 175 (66%) | 12 | 47 | 20 |
| Background noise | 11 | 16.9% | 86 of 173 (50%) | 25 | 62 | 28 |
| Accents | 11 | 10.1% | 118 of 172 (69%) | 15 | 39 | 24 |
| Fast talking | 11 | 16.8% | 104 of 189 (55%) | 20 | 65 | 17 |
| Pauses and “um” | 11 | 15.0% | 94 of 158 (59%) | 17 | 47 | 19 |
| Corrections | 11 | 9.4% | 96 of 170 (56%) | 33 | 41 | 26 |
| Details left out | 11 | 6.6% | 61 of 95 (64%) | 2 | 32 | 25 |
| Several jobs | 11 | 7.6% | 110 of 299 (37%) | 30 | 159 | 52 |
| Similar-sounding numbers | 11 | 6.5% | 118 of 200 (59%) | 15 | 67 | 26 |
| Nothing useful | 11 | 4.4% | 0 of 0 | 0 | 0 | 5 |

## Every invented detail

“Invented” means the paper shows something the note did not say in that place. Often the words were spoken but put under the wrong heading, or a misheard part name is counted once as missed and once as invented.

- clear-01, Parts used: “Cowal” (flagged)
- clear-01, Part price: “42”
- clear-02, Task: “Get it fitted next Wednesday”
- clear-02, Fixed price: “11”
- clear-03, Problems found: “I'd say the wound is weeping”
- clear-05, Parts used: “Attendance”
- clear-05, Part price: “90”
- clear-06, Parts used: “Jetting”
- clear-06, Part price: “90”
- clear-07, Parts used: “Keep forgetting”
- clear-07, Part price: “65” (flagged)
- clear-07, Task: “Keep forgetting to log it”
- clear-08, Problems found: “One tub of grout at fourteen The wall behind the cooker isn't plum”
- clear-08, Task: “Pick one up and stick it on this Thursday”
- clear-09, Work done: “Turned out the torsion springs snapped”
- clear-10, Work done: “Put six new ones up”
- clear-11, Work done: “That's the veterinary clinic sorted, Marlow Vtts on station approach”
- clear-11, Parts used: “Nothing”
- clear-11, Part price: “120”
- clear-11, Task: “If I'd reset her password”
- noise-01, Parts used: “Gue price” (flagged)
- noise-01, Part price: “750”
- noise-02, Task: “He'll get done for that if the cops pull him over”
- noise-02, Fixed price: “189” (flagged)
- noise-03, Problems found: “The wire strained on interam today” (flagged)
- noise-04, Problems found: “The dog walked across the corner by the hose bid”
- noise-05, Problems found: “Windows at Bowment Cot” (flagged)
- noise-05, Problems found: “Alright: that's the retirement floods, all fall flaws outside”
- noise-05, Problems found: “Someone had popped across the tap again”
- noise-05, Parts used: “Report”
- noise-05, Part price: “210”
- noise-05, Task: “Let the wen know”
- noise-05, Task: “Id to run the hose round the back Thats it” (flagged)
- noise-06, Work done: “The lab moed yesterday”
- noise-06, Task: “To come back with the suk grinder” (flagged)
- noise-07, Work done: “Scaled the tank since it was open”
- noise-07, Parts used: “Part”
- noise-07, Part price: “230”
- noise-08, Task: “She has a cousin, Paul, who's looking after that on Saturday”
- noise-08, Task: “It'll be dry in a few days”
- noise-09, Work done: “Unsapped at five sprinkler heads”
- noise-09, Problems found: “I can but it's stuck really” (flagged)
- noise-09, Parts used: “Dill” (flagged)
- noise-09, Part price: “50”
- noise-10, Parts used: “Annual service” (flagged)
- noise-10, Part price: “95”
- noise-11, Problems found: “The outlet bathroom is broke”
- noise-11, Task: “Somebody should put him off”
- accent-01, Problems found: “One emagent say light over the back door” (flagged)
- accent-01, Parts used: “Light”
- accent-01, Part price: “45” (flagged)
- accent-02, Problems found: “There is a red wine stain on that carpet”
- accent-03, Work done: “Wired Indian vera”
- accent-03, Problems found: “When we lifted to tiles”
- accent-04, Work done: “Grazed his knee”
- accent-04, Work done: “Charge her six pounds fifty per hour” (flagged)
- accent-04, Task: “Ride it down”
- accent-05, Problems found: “I think there is water under it” (flagged)
- accent-06, Problems found: “The flu's no right though” (flagged)
- accent-06, Problems found: “Mrs Ogilvy wasn't in”
- accent-06, Parts used: “Standard”
- accent-06, Part price: “80”
- accent-08, Parts used: “Firm” (flagged)
- accent-08, Parts used: “Seats next”
- accent-08, Part price: “18”
- accent-08, Part price: “360”
- accent-08, Task: “Mr Chong says he will treat it himself” (flagged)
- accent-09, Task: “Beck will pick them up”
- accent-10, Problems found: “The bad thing is”
- accent-10, Problems found: “The test turned red” (flagged)
- accent-11, Parts used: “Hours fe”
- accent-11, Part price: “50”
- fast-01, Problems found: “Perhaps not on because it came with no tails, so that's one problem”
- fast-02, Work done: “Saw the sawdust” (flagged)
- fast-04, Problems found: “Side gates not matching either”
- fast-05, Problems found: “Lis a tread on the backsteps” (flagged)
- fast-05, Task: “She's gonna to go through it one of these days”
- fast-05, Task: “There's a parking inspector, Gotta go”
- fast-07, Work done: “Drum wooded drain” (flagged)
- fast-07, Problems found: “There's no labor on top of that”
- fast-08, Parts used: “Limemock” (flagged)
- fast-08, Part price: “19”
- fast-08, Task: “Harry wants to set to the role himself, so leave him to it” (flagged)
- fast-09, Work done: “Treated avan, lovely” (flagged)
- fast-09, Problems found: “The kids weren't on it”
- fast-09, Parts used: “Charging”
- fast-09, Part price: “240”
- fast-09, Task: “This I'll swing by and get it tomorrow”
- fast-11, Parts used: “Jug”
- pauses-01, Problems found: “There, it won't turn it's stuck solid”
- pauses-04, Work done: “Tightened the new post, four spindles at six pound” (flagged)
- pauses-04, Problems found: “The bottom treads”
- pauses-04, Parts used: “Spindles”
- pauses-04, Part price: “6.28” (flagged)
- pauses-05, Parts used: “Eth” (flagged)
- pauses-05, Part price: “145”
- pauses-06, Problems found: “There's a slate gone, A over the porch”
- pauses-06, Parts used: “God”
- pauses-06, Part price: “100”
- pauses-06, Task: “Tomorrow, please God”
- pauses-07, Problems found: “Really struggling”
- pauses-08, Problems found: “The dead bolt that the dead bolt on the back door it's its Like wobbly louth”
- pauses-08, Task: “Vive sixty prospect got him back in”
- pauses-09, Other charges: “Survey fees 135”
- pauses-10, Problems found: “There are yard in inn” (flagged)
- pauses-10, Parts used: “Look”
- pauses-10, Part price: “205” (flagged)
- pauses-10, Task: “She's too she's to poulter it every day until Thursday” (flagged)
- corrections-01, Work done: “Put in two outdoor circuits”
- corrections-01, Parts used: “Outdoor circuits”
- corrections-01, Task: “Make it Friday”
- corrections-02, Work done: “Hey so I cleaned for the Fitzwilliams today”
- corrections-02, Problems found: “The vacuum there is dying”
- corrections-03, Task: “Said I'd leave it for Decklland to do on Friday” (flagged)
- corrections-04, Work done: “She added the side path”
- corrections-05, Problems found: “His clucks slow”
- corrections-06, Parts used: “Ny minutes”
- corrections-06, Part price: “35”
- corrections-06, Task: “Told him I'd send an electrician”
- corrections-07, Problems found: “She wanted the logs splitting”
- corrections-07, Problems found: “There wasn't time”
- corrections-08, Problems found: “Two coats on the front of Gerati's pub, no weight”
- corrections-08, Problems found: “Coats: it only got the one coat”
- corrections-09, Work done: “Cooped all his files across” (flagged)
- corrections-09, Work done: “Cleaned out the fun Drive was ninety nine dollars Took me two hours this morning, Well one and a half if you don't count the cuppa” (flagged)
- corrections-09, Problems found: “Let's not count the cup The butter is swollen That's a high risk”
- corrections-09, Parts used: “Battery”
- corrections-09, Part price: “70” (flagged)
- corrections-10, Work done: “Put replace”
- corrections-10, Parts used: “Afternoon”
- corrections-10, Part price: “65”
- corrections-10, Task: “The bill goes to her and not to him” (flagged)
- corrections-10, Task: “Patch it tomorrow”
- corrections-11, Task: “Him elsewhere, so give that to Andre”
- missing-01, Customer: “Radiator”
- missing-01, Task: “She's going to have a think about it”
- missing-01, Task: “Put my hours down when I get home”
- missing-02, Problems found: “The time is not working, it's stuck un” (flagged)
- missing-02, Task: “Said I'd have to check what rate goes on”
- missing-02, Task: “Sort out the price between us”
- missing-03, Problems found: “I put in a door stop so it doesn't happen again”
- missing-04, Problems found: “Bit of a monster that was It's the bungalow with the Blue gate”
- missing-04, Problems found: “Could be aphids, could be drought”
- missing-05, Work done: “Did the pool for that fellow with the boat”
- missing-05, Problems found: “The light in the deep end's gone”
- missing-05, Task: “Told him I'd have to come back to him on a number”
- missing-08, Task: “Be worried about that come winter”
- missing-09, Work done: “It went round every door on the ground floor and the first floor”
- missing-09, Parts used: “Clive”
- missing-09, Part price: “40” (flagged)
- missing-09, Task: “Make of that what you will”
- missing-09, Task: who: “Make” (flagged)
- missing-10, Work done: “Trimmed the dows”
- missing-10, Problems found: “Yet Gee Day, flaws down at the physio place in Wentworth Arcade”
- missing-10, Problems found: “The adhesive was in special”
- missing-10, Problems found: “Look on the money side, it's whatv is in the email Jacinta sent through”
- missing-11, Date: “2026-09-25”
- missing-11, Problems found: “Clay barred it”
- missing-11, Problems found: “Scratch on the tailgate goes down to the metal”
- several-01, Work done: “It replaced the thermostat on the immersion, six pounds”
- several-01, Problems found: “They'd got no hot water”
- several-01, Problems found: “The tank has got no lagging on it, it's losing heat like nobody's business”
- several-01, Parts used: “Thermostat”
- several-01, Part price: “6” (flagged)
- several-01, Task: “Their manager Stuart is going to buy a jacket for it”
- several-02, Place: “Jacaranda Lane”
- several-02, Work done: “Scrubbed the kitchen floor”
- several-02, Work done: “Cleaned out his fridge”
- several-02, Problems found: “His smoke alarms chirping” (flagged)
- several-02, Problems found: “Mrs Petraaches is getting and traps herself” (flagged)
- several-02, Parts used: “Everybody's”
- several-02, Part price: “28”
- several-02, Task: “Take a battery round for that tomorrow”
- several-03, Problems found: “The fan wobbles, and it's the fan”
- several-03, Price per hour: “90”
- several-04, Parts used: “Yesterday”
- several-04, Part price: “4”
- several-05, Work done: “Turned it off at the meter”
- several-05, Problems found: “There, and that failed”
- several-05, Problems found: “The flue seals perished”
- several-05, Task: “Fit a seal in flat nine tomorrow”
- several-06, Work done: “Put a new pane in, twenty seven pounds fifty forty five minutes”
- several-06, Work done: “Unjammed her front door”
- several-06, Problems found: “After that the scout hut turned lay in a broken window”
- several-06, Problems found: “The scout hut roof felts flapping loose”
- several-06, Problems found: “Front door: it had swollen just twenty minutes and Nina's down for a flat fifteen pounds”
- several-06, Parts used: “Pane”
- several-06, Task: “Says he'll nail it back himself this weekend”
- several-06, Fixed price: “15”
- several-07, Work done: “Gave him his insulin shot one hour this morning also”
- several-07, Problems found: “Her fence has a gap by the shed big enough for Duke to squeeze through”
- several-07, Task: “Plock it with a board tonight”
- several-08, Problems found: “The last five won't go in”
- several-08, Parts used: “Star pickets”
- several-08, Part price: “9”
- several-08, Task: “Fencing Report two Farms On Monday” (flagged)
- several-08, Task: “Hire a rock drill for those next week”
- several-09, Work done: “Cleaned the photo cell”
- several-09, Work done: “Fitted a new circulation pump ninety five”
- several-09, Problems found: “His pipes knock when it starts up”
- several-09, Parts used: “Circulation pump”
- several-09, Task: “Told him I'd clip them properly on the sixteenth”
- several-10, Work done: “Stripped the wallpaper in the dining room, twelve till half past four”
- several-10, Problems found: “The morning that was Whitmore dental practice on Larch Road”
- several-10, Problems found: “One tin of gloss”
- several-10, Parts used: “Paying”
- several-10, Part price: “24”
- several-11, Work done: “Moved the front desk upstairs”
- several-11, Work done: “Took a bunch of old mats to the dump two hour”
- several-11, Problems found: “The stair rail got scuff”
- several-11, Other charges: “Dump fee 30”
- numbers-01, Work done: “Fitted fourteen down lights today”
- numbers-01, Parts used: “Lights today”
- numbers-01, Part price: “6.4”
- numbers-01, Task: “It's pulling well over what it should”
- numbers-02, Task: “That'll be extra”
- numbers-03, Parts used: “Suppliers swapping”
- numbers-03, Part price: “515”
- numbers-04, Task: “They need doing before”
- numbers-04, Task: “Do the pods in Thursday the eleventh”
- numbers-05, Parts used: “Pe” (flagged)
- numbers-05, Part price: “490” (flagged)
- numbers-06, Parts used: “Double”
- numbers-07, Problems found: “She had her tablets, two of the thirty milligram ones”
- numbers-07, Parts used: “Shopping”
- numbers-07, Part price: “0.45”
- numbers-08, Problems found: “The boundary wall at Kerigmark House for Lady Hester Pom” (flagged)
- numbers-08, Task: “That'll be down in a stong I'd want to come back” (flagged)
- numbers-09, Task: “The inspector's gonna have something to say”
- numbers-10, Problems found: “One of the fire exits door thirty”
- numbers-10, Task: “You've got to give it a right shove which defeats the object”
- numbers-10, Task: “The caretaker, Mr Ickwull, will be in that day” (flagged)
- numbers-11, Problems found: “The tap out the back only gives about twelve litres a minute”
- numbers-11, Parts used: “Square meters”
- numbers-11, Parts used: “Laying”
- numbers-11, Part price: “11.9”
- numbers-11, Part price: “818”
- nothing-10, Customer: “Ask Sal”
- nothing-10, Date: “2026-04-12”
- nothing-10, Problems found: “It's got a dodgy axle”
- nothing-10, Task: “She said they'd want two thousand dollars for it”
- nothing-10, Currency: “USD”

## Every wrong detail

- clear-01, Customer: said “Penhaligon”, shown “Penhilligan” (flagged)
- clear-03, Place: said “8 Saint Brigid's Terrace”, shown “8 Bridget's Terrace” (flagged)
- clear-05, Customer: said “Saint Oswin's Primary School”, shown “Primary School” (flagged)
- clear-05, Place: said “Bede Street”, shown “Bead Street”
- clear-05, Task: who: said “me”, shown “Attendance” (flagged)
- clear-08, Customer: said “Donncha Mac Giolla”, shown “Duncho Mak” (flagged)
- clear-08, Part price: said “22”, shown “22” (flagged)
- clear-08, Currency: said “EUR”, shown “USD”
- clear-09, Customer: said “Mr Lindqvist”, shown “Lincvist” (flagged)
- clear-09, Part quantity: said “2”, shown “1”
- clear-10, Place: said “the long barn”, shown “Read Holly's Farm, Long Barn” (flagged)
- clear-11, Customer: said “Marlowe Vets”, shown “Marlow Vtts” (flagged)
- noise-01, Customer: said “Methodist chapel”, shown “Methodist”
- noise-02, Customer: said “Tranh's Bakery”, shown “Righto Tram” (flagged)
- noise-02, Place: said “Dalby Road”, shown “Delby Road” (flagged)
- noise-02, Task: who: said “Tranh”, shown “Tran” (flagged)
- noise-03, Customer: said “Cathal Brannigan”, shown “Caple Branigan” (flagged)
- noise-03, Task: who: said “Fintan”, shown “Cattle's brother Finton” (flagged)
- noise-04, Task: who: said “Luis”, shown “Lewis”
- noise-04, Task: who: said “Luis”, shown “Lewis”
- noise-05, Customer: said “Beaumont Court”, shown “Bowment Cot” (flagged)
- noise-05, Place: said “Beaumont Court”, shown “12 Flat” (flagged)
- noise-07, Customer: said “Pappas Brothers Diner”, shown “Papa” (flagged)
- noise-07, Hours: said “1.75”, shown “1” (flagged)
- noise-07, Task: by when: said “2026-10-26”, shown “2026-10-21”
- noise-08, Customer: said “Mrs Szymanska”, shown “Mrs Shymanver” (flagged)
- noise-08, Task: who: said “Pawel”, shown “Asashvield” (flagged)
- noise-08, Task: by when: said “2026-11-07”, shown “before anyone switches it on”
- noise-09, Customer: said “Kooringal Bowls Club”, shown “Coringle Bulls Club” (flagged)
- noise-09, Place: said “Lachlan Parade”, shown “Lchland Parade” (flagged)
- noise-09, Task: who: said “Deb”, shown “Dead” (flagged)
- noise-10, Customer: said “Fazakerley Carpets”, shown “Intruder Alarm Fasically” (flagged)
- noise-10, Hours: said “1.17”, shown “1” (flagged)
- noise-11, Customer: said “Mrs Whitcomb”, shown “Woodcomn” (flagged)
- noise-11, Place: said “County Road 9”, shown “County Rad” (flagged)
- noise-11, Hours: said “1.25”, shown “1”
- noise-11, Task: who: said “me”, shown “Mrs Wake” (flagged)
- accent-01, Customer: said “Patel and Daughters”, shown “Curzon Rud” (flagged)
- accent-02, Customer: said “Mr Thaddeus Obi”, shown “Mr Thaddius Obi” (flagged)
- accent-03, Customer: said “Papadakis”, shown “Papadaki” (flagged)
- accent-04, Customer: said “Mrs Demir”, shown “Little Yusuf” (flagged)
- accent-04, Task: who: said “Mrs Demir”, shown “Please”
- accent-05, Customer: said “Ms Castellanos”, shown “MS Casilano” (flagged)
- accent-06, Customer: said “Glenlivie Guest House”, shown “Mrs Ogilvy” (flagged)
- accent-07, Customer: said “Saint Colman's Youth Club”, shown “Stain” (flagged)
- accent-07, Place: said “Mill Street”, shown “Youth Club” (flagged)
- accent-08, Place: said “12 Cathedral Walk”, shown “Lotus Garden”
- accent-08, Task: who: said “Mr Cheung”, shown “Advised”
- accent-09, Customer: said “Mrs Haile”, shown “Mrs Hale”
- accent-09, Place: said “74 Orana Street”, shown “Old Flat, 74 Orona Street” (flagged)
- accent-10, Place: said “19 Larkspur Drive”, shown “19 Larksbord Drive” (flagged)
- accent-11, Place: said “Heron Tower”, shown “Harnt Town Flat Salt” (flagged)
- fast-01, Customer: said “Bukowski”, shown “Bukowsk” (flagged)
- fast-01, Place: said “41 Fairholme Avenue”, shown “41 Fair Home Avenue” (flagged)
- fast-01, Task: who: said “Lee”, shown “Me”
- fast-01, Task: by when: said “2026-01-26”, shown “2026-01-23”
- fast-03, Customer: said “Molloy's Butchers”, shown “Howo Listen” (flagged)
- fast-04, Customer: said “Imogen Falconer”, shown “Engine Falkanner” (flagged)
- fast-04, Place: said “Lower Lodge”, shown “Low Lodge” (flagged)
- fast-04, Task: who: said “Imogen”, shown “Rollo” (flagged)
- fast-05, Place: said “27 Sturt Terrace”, shown “27 Step Terrace” (flagged)
- fast-05, Date: said “2026-07-31”, shown “2026-07-26”
- fast-06, Customer: said “Carrow Homes”, shown “Cara Holmes” (flagged)
- fast-06, Task: who: said “Tunde Bakare”, shown “Manager's” (flagged)
- fast-07, Customer: said “Denise Kowalczyk”, shown “Denise Kalzic” (flagged)
- fast-07, Hours: said “0.58”, shown “0.083”
- fast-08, Customer: said “the cricket club”, shown “Crick Club” (flagged)
- fast-08, Place: said “Nettlebed Lane”, shown “Bold Square” (flagged)
- fast-09, Customer: said “Little Wombats”, shown “Childcare Centre” (flagged)
- fast-10, Customer: said “Gillespie”, shown “Mike Gillespie” (flagged)
- fast-10, Part price: said “64”, shown “60” (flagged)
- fast-11, Task: who: said “a volunteer”, shown “The pastor” (flagged)
- pauses-01, Customer: said “Mrs Achterberg”, shown “Sterbergs” (flagged)
- pauses-01, Date: said “2026-02-10”, shown “2026-02-05”
- pauses-02, Customer: said “Dr Whelehan”, shown “Dr Wellerenss” (flagged)
- pauses-02, Place: said “Fernhill”, shown “The Big House” (flagged)
- pauses-02, Price per hour: said “25”, shown “25.25” (flagged)
- pauses-03, Customer: said “Mr Abramowitz”, shown “Mystery Bramovitz” (flagged)
- pauses-04, Customer: said “Kinsella-Brown”, shown “Staggy” (flagged)
- pauses-04, Part price: said “6.2”, shown “6”
- pauses-05, Place: said “Pitman Street”, shown “Pittman Street” (flagged)
- pauses-05, Task: who: said “Joel”, shown “I'm the owner he's going” (flagged)
- pauses-06, Customer: said “the parish hall”, shown “Gutters” (flagged)
- pauses-07, Customer: said “Mrs Mbeki”, shown “Mrs Mmbkey” (flagged)
- pauses-07, Place: said “13 Dovecote Gardens”, shown “13 Dovecot Gardens” (flagged)
- pauses-07, Task: who: said “Themba”, shown “Really” (flagged)
- pauses-07, Price per hour: said “28”, shown “2028” (flagged)
- pauses-08, Customer: said “Mr Villanueva”, shown “Mr Villanuva” (flagged)
- pauses-09, Place: said “48A Clarendon Rise”, shown “Apple Clarendon Rise” (flagged)
- corrections-01, Customer: said “Mr Hargreaves”, shown “Mr Hogeses Numb” (flagged)
- corrections-01, Place: said “16 Tithe Street”, shown “60 Tight Street” (flagged)
- corrections-01, Date: said “2026-03-17”, shown “2026-03-13”
- corrections-01, Task: by when: said “2026-03-20”, shown “2026-03-19”
- corrections-01, Price per hour: said “44”, shown “40” (flagged)
- corrections-02, Customer: said “Fitzsimmons”, shown “Fitzwilliams” (flagged)
- corrections-02, Part price: said “6.5”, shown “650” (flagged)
- corrections-02, Task: who: said “her mother”, shown “Alder” (flagged)
- corrections-04, Customer: said “Mrs Karagiannis”, shown “Mrs Caragionies” (flagged)
- corrections-04, Place: said “9 Coolabah Close”, shown “9 Coolabber Close” (flagged)
- corrections-04, Hours: said “8”, shown “7.5”
- corrections-05, Customer: said “Mr Pemberton-Shah”, shown “Mr Pembertonshaw Tonight” (flagged)
- corrections-05, Hours: said “1.25”, shown “1”
- corrections-05, Task: who: said “me”, shown “Beg” (flagged)
- corrections-06, Customer: said “Theo Vandermeer”, shown “Theo Vandermirenty” (flagged)
- corrections-06, Place: said “77 Bayview Terrace”, shown “7 Bay Terrace” (flagged)
- corrections-06, Task: who: said “his buddy”, shown “Electrician” (flagged)
- corrections-06, Tax rate: said “8.25”, shown “8”
- corrections-07, Place: said “Saint Hilda's vicarage”, shown “Hilda's Vicarage”
- corrections-07, Task: who: said “Reverend Castleton”, shown “Council”
- corrections-07, Task: by when: said “2026-08-25”, shown “2026-08-24”
- corrections-08, Customer: said “Geraghty's pub”, shown “Gerati's pub” (flagged)
- corrections-08, Part quantity: said “4”, shown “3”
- corrections-08, Price per hour: said “35”, shown “30” (flagged)
- corrections-09, Customer: said “Hamish Obermann”, shown “Woeful Fat” (flagged)
- corrections-09, Place: said “Flat 7”, shown “711 Mary Street” (flagged)
- corrections-09, Task: by when: said “2026-09-08”, shown “2026-09-10”
- corrections-10, Customer: said “Mrs Lovelace”, shown “Mr Zelinsky” (flagged)
- corrections-10, Place: said “30 Albion Grove”, shown “Thirty Albion Grove” (flagged)
- corrections-11, Customer: said “Magnolia Trace”, shown “Homeowners Association” (flagged)
- corrections-11, Part price: said “4.75”, shown “4”
- corrections-11, Task: who: said “Andre”, shown “Hector”
- corrections-11, Task: by when: said “2026-04-24”, shown “2026-04-23”
- missing-02, Customer: said “Kilmoran GAA club”, shown “GAA Cub” (flagged)
- missing-10, Customer: said “the physio place”, shown “Yet Gee Day” (flagged)
- several-01, Customer: said “Mrs Rahman”, shown “Mrs Raman” (flagged)
- several-01, Place: said “12 Quayside Mews”, shown “Abbey Street”
- several-01, Hours: said “1”, shown “1.5” (flagged)
- several-01, Task: who: said “me”, shown “Kyside News Dripping Shower” (flagged)
- several-02, Customer: said “Mrs Petrakis”, shown “Mrs Petrak” (flagged)
- several-02, Customer: said “Dhillon”, shown “Mr Cotty” (flagged)
- several-02, Hours: said “2”, shown “1.5”
- several-03, Customer: said “Bettina Rausch”, shown “Batina Rausch” (flagged)
- several-03, Place: said “Sixth Street”, shown “6 Street” (flagged)
- several-03, Task: who: said “Bettina”, shown “Overlook” (flagged)
- several-04, Customer: said “Ruairi Tuohy”, shown “Rudy Tuvi” (flagged)
- several-05, Customer: said “Mr Osei”, shown “Mr Osi” (flagged)
- several-05, Place: said “Flat 3”, shown “Buildings Marlin House, Flat 3, Dock Street” (flagged)
- several-06, Customer: said “Mr and Mrs Lindgren”, shown “Mr and Mrs Lindren” (flagged)
- several-06, Customer: said “the scout hut”, shown “Nina Abyoden” (flagged)
- several-06, Hours: said “2”, shown “0.75”
- several-06, Hours: said “0.75”, shown “0.333”
- several-06, Part price: said “8”, shown “27.5”
- several-07, Customer: said “Mortensen”, shown “Duke”
- several-07, Place: said “Beechnut Court”, shown “8 Mill Pond Road” (flagged)
- several-07, Task: who: said “Mr Mortensen”, shown “Mr Mortenson” (flagged)
- several-08, Place: said “Wirrabilla”, shown “Tarrant Road” (flagged)
- several-08, Date: said “2026-10-05”, shown “2026-10-06”
- several-09, Customer: said “Little Acorns”, shown “Town Little” (flagged)
- several-10, Date: said “2026-04-29”, shown “2026-04-24”
- several-10, Hours: said “3”, shown “4.5”
- several-11, Customer: said “Professor Anand”, shown “Professor End” (flagged)
- several-11, Place: said “409 Sycamore”, shown “260 Canal Street” (flagged)
- several-11, Date: said “2026-07-28”, shown “2026-07-29”
- several-11, Hours: said “3”, shown “2” (flagged)
- numbers-01, Customer: said “Mr Dhaliwal”, shown “Mr Dallywall” (flagged)
- numbers-02, Hours: said “1.33”, shown “1” (flagged)
- numbers-03, Customer: said “Ellershaw”, shown “Ellishhaws” (flagged)
- numbers-04, Customer: said “Zephyr Parcels”, shown “Zevapostles Bay” (flagged)
- numbers-04, Place: said “Bay 16”, shown “1690 Foundry Road” (flagged)
- numbers-05, Place: said “60 Saint Finbarr's Park”, shown “60 Saint Finbars Park” (flagged)
- numbers-05, Task: who: said “Colm”, shown “Comb” (flagged)
- numbers-06, Customer: said “Oleander Property Group”, shown “Customers Oleander Property Group”
- numbers-06, Place: said “80 Gristmill Road”, shown “80 Cristal Road” (flagged)
- numbers-07, Customer: said “Miss Nakamura”, shown “Miss Nakamura Fat” (flagged)
- numbers-07, Place: said “Flat 13”, shown “13 Elder Court” (flagged)
- numbers-08, Customer: said “Lady Hester Pomeroy”, shown “Lady Hester Pom” (flagged)
- numbers-08, Place: said “Carrigmore House”, shown “Kerigmark House” (flagged)
- numbers-09, Customer: said “Jerome Whitlock”, shown “Jerem Whitlock Hung” (flagged)
- numbers-10, Part price: said “5.5”, shown “5.5”
