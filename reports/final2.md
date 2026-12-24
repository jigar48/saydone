# Final test, version 2

110 notes, 65 minutes of computer-made speech. 4 cores, Intel(R) Xeon(R) Processor @ 2.10GHz, Chromium 159.0.8154.112.

- Words heard right: **90.0%** (word error rate 10.0%, 9841 words)
- Time per note: **1.6 s** in the middle, 2.4 s at most, for notes of 36 s on average. Loading the models took 7.1 s.

| Field | Said in the notes | Correct | Wrong | Missed | Invented | Wrong or invented, but flagged “please check” | Correct, flagged anyway |
|---|---|---|---|---|---|---|---|
| Customer | 107 | 26 (24%) | 73 | 8 | 2 | 71 of 75 | 19 of 26 |
| Place | 100 | 38 (38%) | 49 | 13 | 1 | 49 of 50 | 29 of 38 |
| Date | 98 | 82 (84%) | 3 | 13 | 1 | 1 of 4 | 18 of 82 |
| Hours | 97 | 73 (75%) | 16 | 8 | 2 | 10 of 18 | 20 of 73 |
| Work done | 238 | 177 (74%) | 0 | 61 | 32 | 19 of 32 | 24 of 177 |
| Problems found | 144 | 118 (82%) | 0 | 26 | 39 | 18 of 39 | 19 of 118 |
| Parts used | 79 | 53 (67%) | 0 | 26 | 29 | 18 of 29 | 13 of 53 |
| Part quantity | 71 | 44 (62%) | 3 | 24 | 0 | 2 of 3 | 9 of 44 |
| Part price | 70 | 34 (49%) | 13 | 23 | 19 | 17 of 32 | 20 of 34 |
| Task | 144 | 115 (80%) | 0 | 29 | 33 | 20 of 33 | 28 of 115 |
| Task: who | 138 | 67 (49%) | 29 | 42 | 1 | 23 of 30 | 12 of 67 |
| Task: by when | 120 | 84 (70%) | 9 | 27 | 2 | 3 of 11 | 9 of 84 |
| Price per hour | 49 | 38 (78%) | 5 | 6 | 1 | 4 of 6 | 10 of 38 |
| Fixed price | 45 | 29 (64%) | 5 | 11 | 7 | 9 of 12 | 18 of 29 |
| Other charges | 15 | 10 (67%) | 1 | 4 | 3 | 0 of 4 | 0 of 10 |
| Tax rate | 15 | 12 (80%) | 1 | 2 | 0 | 1 of 1 | 2 of 12 |
| Currency | 101 | 92 (91%) | 1 | 8 | 0 | 0 of 1 | 0 of 92 |
| **All fields** | 1631 | 1092 (67%) | 208 | 331 | 172 | 265 of 380 | 250 of 1092 |
| Invoice total | 98 | 42 (43%) | 46 | 10 | 2 | 0 of 48 | 0 of 42 |

| Kind of note | Notes | Word error rate | Correct | Wrong | Missed | Invented |
|---|---|---|---|---|---|---|
| Clear speech | 11 | 6.3% | 143 of 175 (82%) | 19 | 13 | 14 |
| Background noise | 11 | 16.9% | 105 of 173 (61%) | 31 | 37 | 27 |
| Accents | 11 | 10.1% | 127 of 172 (74%) | 19 | 26 | 18 |
| Fast talking | 11 | 16.8% | 113 of 189 (60%) | 22 | 54 | 17 |
| Pauses and “um” | 11 | 15.0% | 109 of 158 (69%) | 19 | 30 | 17 |
| Corrections | 11 | 9.4% | 96 of 170 (56%) | 34 | 40 | 18 |
| Details left out | 11 | 6.6% | 71 of 95 (75%) | 5 | 19 | 17 |
| Several jobs | 11 | 7.6% | 181 of 299 (61%) | 36 | 82 | 22 |
| Similar-sounding numbers | 11 | 6.5% | 147 of 200 (74%) | 23 | 30 | 22 |
| Nothing useful | 11 | 4.4% | 0 of 0 | 0 | 0 | 0 |

## Every invented detail

“Invented” means the paper shows something the note did not say in that place. Often the words were spoken but put under the wrong heading, or a misheard part name is counted once as missed and once as invented.

- clear-01, Parts used: “Cowal” (flagged)
- clear-01, Part price: “42”
- clear-02, Problems found: “Water was green as a frog when I got here”
- clear-05, Work done: “The upright in the Hall” (flagged)
- clear-05, Other charges: “Other charge 90”
- clear-06, Problems found: “Solid like candle wax” (flagged)
- clear-07, Work done: “Showed Priya” (flagged)
- clear-07, Problems found: “Biscuit is a wriggler” (flagged)
- clear-08, Problems found: “Fifteen Weavers caught” (flagged)
- clear-08, Problems found: “The wall behind the cooker isn't plum”
- clear-08, Task: “So I'll pick one up and stick it on this Thursday”
- clear-10, Work done: “Put six new ones up”
- clear-11, Parts used: “Card”
- clear-11, Task: “They really want a second access point up there” (flagged)
- noise-01, Work done: “Three lifts all ting and tight” (flagged)
- noise-01, Work done: “Bring the bots to Loyal first clean” (flagged)
- noise-04, Work done: “Use three yards of mix at one hundred and forty dollars a yard” (flagged)
- noise-04, Problems found: “Heads up, the dog walked across the corner by the hose bid” (flagged)
- noise-05, Work done: “The li gloss in and out” (flagged)
- noise-05, Problems found: “Someone had popped across the tap again” (flagged)
- noise-05, Task: “Let the wen know” (flagged)
- noise-05, Task: “Id to run the hose round the back Thats it” (flagged)
- noise-06, Work done: “It took me and the lab moed yesterday” (flagged)
- noise-06, Task: “To come back with the suk grinder, he's set any time in the next fortnight” (flagged)
- noise-06, Other charges: “Getting rid of the chickens 60”
- noise-07, Work done: “Scaled the tank since it was open”
- noise-08, Work done: “The box room and the landing” (flagged)
- noise-08, Parts used: “Skin” (flagged)
- noise-08, Parts used: “Skin” (flagged)
- noise-08, Part price: “9”
- noise-08, Part price: “50”
- noise-08, Task: “She has a cousin, Paul, who's looking after that on Saturday”
- noise-08, Task: “It'll be dry in a few days” (flagged)
- noise-09, Work done: “Unsapped at five sprinkler heads”
- noise-09, Parts used: “Dill” (flagged)
- noise-09, Part price: “50”
- noise-11, Problems found: “The outlet bathroom is broke”
- noise-11, Problems found: “In fifteen minutes, mostly finding the lid” (flagged)
- noise-11, Parts used: “Filter” (flagged)
- noise-11, Task: “Guess we too it after that” (flagged)
- noise-11, Task: “Somebody should put him off”
- accent-01, Work done: “One emagent say light over the back door” (flagged)
- accent-01, Parts used: “Light”
- accent-01, Part price: “45” (flagged)
- accent-02, Problems found: “Sorry: it isn't coming out, I tried three times” (flagged)
- accent-03, Work done: “Wired Indian vera”
- accent-03, Parts used: “Indian vera” (flagged)
- accent-04, Task: “It's nothing but I have to ride it down” (flagged)
- accent-05, Problems found: “I think there is water under it”
- accent-06, Problems found: “The flu's no right though” (flagged)
- accent-06, Problems found: “I'm not happy with that at all”
- accent-07, Parts used: “Fore” (flagged)
- accent-07, Parts used: “Trded wood back wheel” (flagged)
- accent-08, Parts used: “Firm” (flagged)
- accent-08, Part price: “18”
- accent-08, Task: “Mr Chong says he will treat it himself” (flagged)
- accent-09, Task: “Beck will pick them up”
- accent-10, Work done: “Finished the nursery yesterday” (flagged)
- accent-10, Problems found: “The test turned red. With a baby coming, that's serious”
- fast-01, Work done: “Among all the wall units”
- fast-05, Problems found: “Lis a tread on the backsteps” (flagged)
- fast-05, Parts used: “Double” (flagged)
- fast-05, Part price: “4”
- fast-05, Task: “There's a parking inspector, Gotta go”
- fast-06, Work done: “Spect at the footings and the damp course this morning” (flagged)
- fast-06, Problems found: “Footings passed”
- fast-06, Task: “Sight manager's toned back here” (flagged)
- fast-06, Task: “Rinspect the damp course Friday” (flagged)
- fast-06, Fixed price: “920”
- fast-08, Parts used: “Limemock” (flagged)
- fast-08, Part price: “19”
- fast-08, Task: “Harry wants to set to the role himself, so leave him to it” (flagged)
- fast-09, Work done: “Got my long hose, this”
- fast-09, Problems found: “I've taped it for now”
- fast-09, Task: “Swing by and get it tomorrow”
- fast-10, Work done: “Finish that today” (flagged)
- pauses-02, Work done: “Cut there” (flagged)
- pauses-03, Fixed price: “160” (flagged)
- pauses-04, Work done: “Tightened the new post, four spindles at six pound” (flagged)
- pauses-04, Problems found: “The bottom treads”
- pauses-04, Problems found: “Split, right, write a crap” (flagged)
- pauses-04, Parts used: “Post” (flagged)
- pauses-04, Part price: “6.28” (flagged)
- pauses-05, Problems found: “Yesterday that was” (flagged)
- pauses-05, Parts used: “Eth” (flagged)
- pauses-05, Part price: “145”
- pauses-06, Problems found: “There's a slate gone, A over the porch”
- pauses-06, Parts used: “Downpipe” (flagged)
- pauses-06, Task: “On the notice board” (flagged)
- pauses-08, Problems found: “The dead bolt that the dead bolt on the back door it's its Like wobbly louth”
- pauses-08, Task: by when: “2026-03-14”
- pauses-10, Task: “She's to poulter it every day until Thursday” (flagged)
- pauses-11, Task: “Preeti's going to collect The Plat'on on Tuesday” (flagged)
- corrections-01, Work done: “Put in two outdoor circuits”
- corrections-01, Problems found: “I don't like it”
- corrections-01, Parts used: “Outdoor”
- corrections-01, Parts used: “Outdoor circuits”
- corrections-02, Work done: “Used up a whole bottle that was five dollars” (flagged)
- corrections-02, Fixed price: “650” (flagged)
- corrections-03, Task: “Decklan's off” (flagged)
- corrections-05, Problems found: “His clucks slow” (flagged)
- corrections-08, Work done: “It only got the one coat, the rain came” (flagged)
- corrections-08, Fixed price: “35” (flagged)
- corrections-09, Work done: “Cleaned out the fun Drive was ninety nine dollars” (flagged)
- corrections-09, Problems found: “The butter is swollen”
- corrections-09, Problems found: “Butter: that's a high risk” (flagged)
- corrections-09, Task: “No stuff it” (flagged)
- corrections-09, Fixed price: “70” (flagged)
- corrections-10, Task: “Patch it tomorrow”
- corrections-11, Parts used: “Home invoices” (flagged)
- corrections-11, Part price: “75” (flagged)
- missing-01, Task: “Put my hours down when I get home”
- missing-02, Hours: “10”
- missing-02, Problems found: “Flood lights”
- missing-02, Problems found: “The time is not working, it's stuck un” (flagged)
- missing-03, Problems found: “You can see it when the sun hits”
- missing-04, Customer: “Leylander” (flagged)
- missing-05, Problems found: “The light in the deep end's gone”
- missing-06, Date: “2026-01-01” (flagged)
- missing-07, Place: “Chute” (flagged)
- missing-08, Customer: “Retired Guard” (flagged)
- missing-08, Task: by when: “when I don't” (flagged)
- missing-09, Hours: “3” (flagged)
- missing-09, Work done: “It went round every door on the ground floor and the first floor”
- missing-09, Task: who: “Hostel” (flagged)
- missing-10, Work done: “Trimmed the dows so they'd clap”
- missing-11, Problems found: “Scratch on the tailgate goes down to the metal”
- missing-11, Task: “He's leaving a tip for sure” (flagged)
- several-02, Task: “Mrs Petraaches is getting and traps herself” (flagged)
- several-03, Problems found: “Fan wobbles: it isn't the mount, so she's returning it” (flagged)
- several-03, Price per hour: “90”
- several-05, Problems found: “The flue seals perished, so I've turned it off at the meter”
- several-06, Work done: “Put a new pane in, twenty seven pounds fifty forty five minutes” (flagged)
- several-06, Work done: “Unjammed her front door, it had swollen” (flagged)
- several-06, Problems found: “After that the scout hut turned lay in a broken window”
- several-06, Parts used: “Latch” (flagged)
- several-06, Parts used: “Pane”
- several-06, Part price: “27.5” (flagged)
- several-06, Part price: “27.5”
- several-07, Task: “Let Mr Mortenson know”
- several-07, Task: “Plock it with a board tonight”
- several-07, Task: “Shauna's spare Kyack by Christmas Eve” (flagged)
- several-08, Work done: “Drove twenty star pickets there nine dollars each”
- several-08, Problems found: “The ground's solid rock along the creek, so the last five won't go in” (flagged)
- several-08, Parts used: “Star”
- several-08, Parts used: “Star pickets”
- several-08, Part price: “9”
- several-08, Task: “Hire a rock drill for those next week”
- several-09, Other charges: “Callout 50”
- several-10, Fixed price: “90” (flagged)
- numbers-01, Work done: “Fitted fourteen down lights today”
- numbers-01, Parts used: “Down lights”
- numbers-01, Part price: “6.4”
- numbers-02, Parts used: “Regulator”
- numbers-04, Problems found: “Rear brake pads: that's below the limits so they need doing before. It goes far” (flagged)
- numbers-04, Task: “Do the pods in Thursday the eleventh”
- numbers-05, Problems found: “I'd say it's the gutter”
- numbers-05, Parts used: “Sitting room”
- numbers-05, Part price: “19” (flagged)
- numbers-06, Work done: “Finished up yesterday”
- numbers-06, Parts used: “Unit” (flagged)
- numbers-06, Part price: “18” (flagged)
- numbers-06, Fixed price: “150” (flagged)
- numbers-07, Parts used: “Shopping”
- numbers-07, Part price: “0.45”
- numbers-07, Task: “Her nephew Kenji is visiting on the nineteenth”
- numbers-08, Problems found: “That'll be down in a stong” (flagged)
- numbers-10, Task: “The caretaker, Mr Ickwull, will be in that day” (flagged)
- numbers-11, Work done: “Seventy square meters”
- numbers-11, Problems found: “The tap out the back only gives about twelve litres a minute”
- numbers-11, Parts used: “Square meters” (flagged)
- numbers-11, Part price: “11.9”

## Every wrong detail

- clear-01, Customer: said “Penhaligon”, shown “Penhilligan” (flagged)
- clear-01, Place: said “Tern Cottage”, shown “Turn Cottage Out OnQarry Road” (flagged)
- clear-02, Customer: said “Vukovic”, shown “Vukovik” (flagged)
- clear-02, Hours: said “1.5”, shown “9”
- clear-03, Customer: said “Mr Lenihan”, shown “Mr”
- clear-03, Place: said “8 Saint Brigid's Terrace”, shown “Stain, Bridget's Terrace, Number 8” (flagged)
- clear-05, Customer: said “Saint Oswin's Primary School”, shown “Saint Oswyin's Primary School” (flagged)
- clear-05, Place: said “Bede Street”, shown “Bead Street” (flagged)
- clear-05, Task: who: said “me”, shown “Saint Oswyin's Primary School” (flagged)
- clear-06, Fixed price: said “190”, shown “90”
- clear-07, Place: said “Unit 5”, shown “Unit 590 Fernyway” (flagged)
- clear-08, Customer: said “Donncha Mac Giolla”, shown “Duncho Mak Iola” (flagged)
- clear-08, Part price: said “22”, shown “22” (flagged)
- clear-08, Currency: said “EUR”, shown “USD”
- clear-09, Customer: said “Mr Lindqvist”, shown “Lincvist” (flagged)
- clear-10, Customer: said “Hollis Farm”, shown “Holly's Farm” (flagged)
- clear-10, Place: said “the long barn”, shown “Long Barn” (flagged)
- clear-11, Customer: said “Marlowe Vets”, shown “Marlow Vtts” (flagged)
- clear-11, Task: by when: said “2026-08-25”, shown “2026-08-20”
- noise-01, Customer: said “Methodist chapel”, shown “Del Ai Scaffs” (flagged)
- noise-01, Hours: said “5”, shown “8”
- noise-02, Customer: said “Tranh's Bakery”, shown “Tram St” (flagged)
- noise-02, Place: said “Dalby Road”, shown “Delby Road” (flagged)
- noise-02, Task: who: said “Tranh”, shown “Tran” (flagged)
- noise-03, Customer: said “Cathal Brannigan”, shown “Caple Branigan” (flagged)
- noise-03, Place: said “Knockroe”, shown “Nnockgrove” (flagged)
- noise-03, Task: who: said “Fintan”, shown “Cattle's brother Finton” (flagged)
- noise-04, Customer: said “Abernathy”, shown “Abernathy Residence” (flagged)
- noise-04, Task: who: said “Luis”, shown “Lewis”
- noise-04, Task: who: said “Luis”, shown “Lewis”
- noise-04, Fixed price: said “1100”, shown “1” (flagged)
- noise-05, Customer: said “Beaumont Court”, shown “Bowment Cot” (flagged)
- noise-05, Place: said “Beaumont Court”, shown “Flat 19 Second Floor” (flagged)
- noise-05, Task: who: said “Mr Oyelaran”, shown “Mr Oil” (flagged)
- noise-06, Place: said “The Old Rectory”, shown “Rectory Church Lane” (flagged)
- noise-07, Customer: said “Pappas Brothers Diner”, shown “Papa's Broth's Diner” (flagged)
- noise-07, Hours: said “1.75”, shown “1” (flagged)
- noise-07, Task: by when: said “2026-10-26”, shown “2026-10-21”
- noise-08, Customer: said “Mrs Szymanska”, shown “Mrs Shymanver” (flagged)
- noise-08, Place: said “23 Ashfield”, shown “23 Asashvield” (flagged)
- noise-08, Task: who: said “Pawel”, shown “Mrs Shymanver” (flagged)
- noise-08, Task: by when: said “2026-11-07”, shown “before anyone switches it” (flagged)
- noise-09, Customer: said “Kooringal Bowls Club”, shown “Coringle Bulls Club” (flagged)
- noise-09, Place: said “Lachlan Parade”, shown “Lchland Parade” (flagged)
- noise-09, Part price: said “12.5”, shown “12” (flagged)
- noise-09, Task: who: said “Deb”, shown “Dead from” (flagged)
- noise-10, Customer: said “Fazakerley Carpets”, shown “Alarm Fasically Carpets” (flagged)
- noise-11, Customer: said “Mrs Whitcomb”, shown “Woodcomn Property” (flagged)
- noise-11, Place: said “County Road 9”, shown “County Rad 9” (flagged)
- noise-11, Task: who: said “me”, shown “Mrs Wake” (flagged)
- accent-01, Customer: said “Patel and Daughters”, shown “And Daughters”
- accent-01, Place: said “Curzon Road”, shown “Patel” (flagged)
- accent-02, Customer: said “Mr Thaddeus Obi”, shown “Mr Thaddius Obi” (flagged)
- accent-03, Customer: said “Papadakis”, shown “Wither Papadaki” (flagged)
- accent-04, Customer: said “Mrs Demir”, shown “Mrs Demia” (flagged)
- accent-04, Task: who: said “Mrs Demir”, shown “Mrs Demier” (flagged)
- accent-05, Customer: said “Ms Castellanos”, shown “MS Casilano” (flagged)
- accent-06, Customer: said “Glenlivie Guest House”, shown “Glen Ley” (flagged)
- accent-06, Hours: said “1.33”, shown “2.33” (flagged)
- accent-07, Customer: said “Saint Colman's Youth Club”, shown “Colman's Youth Club” (flagged)
- accent-07, Place: said “Mill Street”, shown “Their All on Mill Strait” (flagged)
- accent-07, Task: who: said “Oisin”, shown “Eyen” (flagged)
- accent-08, Place: said “12 Cathedral Walk”, shown “Twelfth Cathedral Walk”
- accent-09, Customer: said “Mrs Haile”, shown “Mrs Hale”
- accent-09, Place: said “74 Orana Street”, shown “74 Orona Street” (flagged)
- accent-09, Task: who: said “Bek”, shown “Mrs Hale” (flagged)
- accent-10, Place: said “19 Larkspur Drive”, shown “19 Larksbord Drive” (flagged)
- accent-11, Place: said “Heron Tower”, shown “Is Lane” (flagged)
- accent-11, Task: who: said “the phone company”, shown “Me”
- fast-01, Customer: said “Bukowski”, shown “Bukowsk's Kitchen” (flagged)
- fast-01, Place: said “41 Fairholme Avenue”, shown “41 Fair Home Avenue” (flagged)
- fast-03, Customer: said “Molloy's Butchers”, shown “Chefront and Patrick Street” (flagged)
- fast-03, Date: said “2026-04-23”, shown “2026-04-21”
- fast-04, Customer: said “Imogen Falconer”, shown “Engine Falkanner” (flagged)
- fast-04, Place: said “Lower Lodge”, shown “Low Lodge” (flagged)
- fast-04, Task: who: said “Imogen”, shown “Me”
- fast-05, Customer: said “Nguyen”, shown “Non” (flagged)
- fast-05, Place: said “27 Sturt Terrace”, shown “27 Step Terrace” (flagged)
- fast-05, Task: who: said “Duc”, shown “Her son in law” (flagged)
- fast-06, Customer: said “Carrow Homes”, shown “Cara Holmes” (flagged)
- fast-06, Task: who: said “Tunde Bakare”, shown “Manager” (flagged)
- fast-07, Customer: said “Denise Kowalczyk”, shown “Denise Kalzic” (flagged)
- fast-07, Hours: said “0.58”, shown “0.083”
- fast-08, Customer: said “the cricket club”, shown “Crick Club” (flagged)
- fast-08, Place: said “Nettlebed Lane”, shown “Nettled Lane, End It Moss, Bold Square” (flagged)
- fast-08, Hours: said “5”, shown “10” (flagged)
- fast-10, Customer: said “Gillespie”, shown “Mike Gillespie” (flagged)
- fast-10, Part price: said “64”, shown “60” (flagged)
- fast-11, Customer: said “Pastor Greer”, shown “Dreveway” (flagged)
- fast-11, Hours: said “2.25”, shown “2.83” (flagged)
- fast-11, Task: who: said “a volunteer”, shown “Pastor” (flagged)
- pauses-01, Customer: said “Mrs Achterberg”, shown “Sterbergs” (flagged)
- pauses-02, Customer: said “Dr Whelehan”, shown “Dr Wellerenss” (flagged)
- pauses-02, Price per hour: said “25”, shown “25.25” (flagged)
- pauses-03, Customer: said “Mr Abramowitz”, shown “Mystery Bramovitz” (flagged)
- pauses-04, Customer: said “Kinsella-Brown”, shown “Kin Sella” (flagged)
- pauses-04, Place: said “70 Wharfside”, shown “Number 7” (flagged)
- pauses-04, Part price: said “6.2”, shown “6”
- pauses-05, Place: said “Pitman Street”, shown “Pittman Street” (flagged)
- pauses-05, Part price: said “145”, shown “100” (flagged)
- pauses-06, Place: said “the parish hall”, shown “Balinakura” (flagged)
- pauses-06, Fixed price: said “100”, shown “104”
- pauses-07, Customer: said “Mrs Mbeki”, shown “Mrs Mmbkey” (flagged)
- pauses-07, Place: said “13 Dovecote Gardens”, shown “13 Dovecot Gardens” (flagged)
- pauses-07, Task: who: said “Themba”, shown “Mrs Mmbkey” (flagged)
- pauses-07, Price per hour: said “28”, shown “2028” (flagged)
- pauses-08, Customer: said “Mr Villanueva”, shown “Mr Villanuva” (flagged)
- pauses-08, Place: said “560 Prospect”, shown “Vive 60 Prospect” (flagged)
- pauses-09, Place: said “48A Clarendon Rise”, shown “48A” (flagged)
- pauses-10, Place: said “the yard”, shown “Inn, Klonbrak” (flagged)
- corrections-01, Customer: said “Mr Hargreaves”, shown “Mr Hogeses Numb” (flagged)
- corrections-01, Place: said “16 Tithe Street”, shown “60 Tight Street, Surrey, 16 1 6, Sixties” (flagged)
- corrections-01, Price per hour: said “44”, shown “40” (flagged)
- corrections-02, Customer: said “Fitzsimmons”, shown “Fitz Williams” (flagged)
- corrections-02, Place: said “210 Alder Court”, shown “0” (flagged)
- corrections-03, Customer: said “Mulqueen”, shown “Mulkweenenss Tobar Lodge” (flagged)
- corrections-03, Task: by when: said “2026-05-08”, shown “same day”
- corrections-04, Customer: said “Mrs Karagiannis”, shown “Mrs Caragionies” (flagged)
- corrections-04, Place: said “9 Coolabah Close”, shown “9 Coolabber Close” (flagged)
- corrections-04, Task: who: said “Stavros”, shown “Kon” (flagged)
- corrections-05, Customer: said “Mr Pemberton-Shah”, shown “Mr Pembertonshaw” (flagged)
- corrections-05, Hours: said “1.25”, shown “1”
- corrections-05, Task: who: said “Farah”, shown “His” (flagged)
- corrections-06, Customer: said “Theo Vandermeer”, shown “Theo Vandermirenty” (flagged)
- corrections-06, Place: said “77 Bayview Terrace”, shown “7 Bay Terrace” (flagged)
- corrections-06, Hours: said “1.5”, shown “8.25”
- corrections-06, Tax rate: said “8.25”, shown “8” (flagged)
- corrections-07, Hours: said “5”, shown “300”
- corrections-07, Task: who: said “me”, shown “The council”
- corrections-07, Task: by when: said “2026-08-25”, shown “2026-08-24”
- corrections-07, Fixed price: said “300”, shown “340” (flagged)
- corrections-08, Customer: said “Geraghty's pub”, shown “Gerati” (flagged)
- corrections-08, Part quantity: said “4”, shown “3”
- corrections-08, Task: by when: said “2026-07-24”, shown “2026-07-23”
- corrections-08, Price per hour: said “35”, shown “30” (flagged)
- corrections-09, Customer: said “Hamish Obermann”, shown “Lapk” (flagged)
- corrections-09, Place: said “Flat 7”, shown “Fat 711 Mary Street” (flagged)
- corrections-09, Hours: said “1.5”, shown “2” (flagged)
- corrections-09, Task: by when: said “2026-09-08”, shown “2026-09-10”
- corrections-10, Customer: said “Mrs Lovelace”, shown “Mr Zelinsky” (flagged)
- corrections-10, Fixed price: said “65”, shown “4” (flagged)
- corrections-11, Part price: said “4.75”, shown “4” (flagged)
- corrections-11, Task: who: said “Andre”, shown “My guy Hector”
- corrections-11, Task: by when: said “2026-04-24”, shown “2026-04-23” (flagged)
- missing-02, Customer: said “Kilmoran GAA club”, shown “GAA Cub” (flagged)
- missing-02, Place: said “Kilmoran”, shown “Ciloran Fall” (flagged)
- missing-02, Task: by when: said “whenever I'm next in the wholesaler's”, shown “whenever I'm next in the wholesaler”
- missing-10, Customer: said “the physio place”, shown “Gee Day Flaws” (flagged)
- missing-10, Task: who: said “Jacinta”, shown “Gee Day Flaws” (flagged)
- several-01, Customer: said “Mrs Rahman”, shown “Mrs Raman” (flagged)
- several-01, Place: said “12 Quayside Mews”, shown “12 Kyside News Dripping Shower” (flagged)
- several-01, Part price: said “16”, shown “6” (flagged)
- several-01, Task: who: said “Stewart”, shown “Their manager Stuart” (flagged)
- several-02, Customer: said “Mrs Petrakis”, shown “Mrs Petrak” (flagged)
- several-02, Customer: said “Dhillon”, shown “Dylan”
- several-02, Customer: said “Mr Cottee”, shown “Mr Cotty” (flagged)
- several-02, Date: said “2026-03-12”, shown “2026-03-11”
- several-02, Price per hour: said “28”, shown “35”
- several-03, Customer: said “Bettina Rausch”, shown “Batina Rausch” (flagged)
- several-03, Place: said “Sixth Street”, shown “6, Street” (flagged)
- several-04, Customer: said “Ruairi Tuohy”, shown “Rudy Tuvi Beyond” (flagged)
- several-04, Place: said “Lisnagry”, shown “Lisnagri” (flagged)
- several-04, Date: said “2026-06-08”, shown “2026-06-09”
- several-04, Hours: said “2”, shown “9” (flagged)
- several-05, Customer: said “Mr Osei”, shown “Mr Osi” (flagged)
- several-05, Place: said “Flat 3”, shown “Buildings Marlin House, Dock Street Flat” (flagged)
- several-05, Hours: said “0.83”, shown “0.5” (flagged)
- several-06, Customer: said “Mr and Mrs Lindgren”, shown “Mr and Mrs Lindren” (flagged)
- several-06, Customer: said “the scout hut”, shown “Nina Abyoden” (flagged)
- several-06, Place: said “51 Heron's Reach”, shown “50 Herons's Reach” (flagged)
- several-06, Hours: said “2”, shown “0.75”
- several-06, Hours: said “0.75”, shown “0.333” (flagged)
- several-07, Customer: said “Mortensen”, shown “Mortens” (flagged)
- several-07, Customer: said “Shauna Ortega”, shown “Shauna Ortiga” (flagged)
- several-07, Place: said “Beechnut Court”, shown “Beach Ecourt” (flagged)
- several-07, Task: who: said “Mr Mortensen”, shown “Mr” (flagged)
- several-08, Place: said “Wirrabilla”, shown “Tarrant Road” (flagged)
- several-08, Hours: said “6”, shown “10” (flagged)
- several-09, Customer: said “Little Acorns”, shown “Old Town Little Acorns” (flagged)
- several-09, Customer: said “Peadar Quilty”, shown “PDarQilty” (flagged)
- several-09, Task: who: said “Yvonne”, shown “Ifon that” (flagged)
- several-10, Customer: said “Mr Bassey”, shown “Mr Bassy” (flagged)
- several-10, Place: said “The Old Forge”, shown “Forge” (flagged)
- several-10, Task: who: said “Vince”, shown “Mr Bassy” (flagged)
- several-11, Customer: said “Professor Anand”, shown “Professor End” (flagged)
- numbers-01, Customer: said “Mr Dhaliwal”, shown “Mr Dallywall” (flagged)
- numbers-02, Other charges: said “trip fee 19.95”, shown “Trip fee 1995”
- numbers-03, Customer: said “Ellershaw”, shown “Ellishhaws” (flagged)
- numbers-03, Task: who: said “the supplier”, shown “The suppliers”
- numbers-04, Customer: said “Zephyr Parcels”, shown “Zevapostles Bay” (flagged)
- numbers-04, Place: said “Bay 16”, shown “1690 Foundry Road” (flagged)
- numbers-04, Part quantity: said “5”, shown “18” (flagged)
- numbers-04, Part quantity: said “1”, shown “18” (flagged)
- numbers-04, Part price: said “18.5”, shown “13” (flagged)
- numbers-05, Place: said “60 Saint Finbarr's Park”, shown “60 Saint Finbars Park, Mrs Costigan” (flagged)
- numbers-05, Task: who: said “Colm”, shown “My brother Comb” (flagged)
- numbers-06, Place: said “80 Gristmill Road”, shown “80 Cristal Road” (flagged)
- numbers-06, Part price: said “240”, shown “240” (flagged)
- numbers-07, Customer: said “Miss Nakamura”, shown “Miss Nakamura Fat” (flagged)
- numbers-07, Place: said “Flat 13”, shown “13 Elder Court” (flagged)
- numbers-08, Customer: said “Lady Hester Pomeroy”, shown “Lady Hester Pom” (flagged)
- numbers-08, Place: said “Carrigmore House”, shown “Kerigmark House” (flagged)
- numbers-08, Part price: said “12.8”, shown “8” (flagged)
- numbers-09, Customer: said “Jerome Whitlock”, shown “Jerem Whitlock Hung” (flagged)
- numbers-09, Part price: said “14”, shown “400” (flagged)
- numbers-09, Part price: said “16.75”, shown “14”
- numbers-10, Place: said “118 Kestrel Way”, shown “Kestrel Way, Number, 118” (flagged)
- numbers-10, Part price: said “40.14”, shown “5.5” (flagged)
