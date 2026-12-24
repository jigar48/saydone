// Word lists for the plain-code rules. General English and trade words, not names or phrases from the test notes.
export const set = (s: string) => new Set(s.trim().split(/\s+/));
export const TITLES = set("mr mrs miss ms mister missus misses missis dr doctor sir lady father sister reverend");
export const STREETS = set(
  "street road lane avenue drive row close court grove way hill terrace rise walk yard parade place crescent gardens garden square mews loop trail boulevard cottages highway parkway circle alley wharf quay bank green common heights view park path plaza pike turnpike bend ridge mount vale esplanade promenade embankment run creek acres field fields bridge gate wynd brae strand quays",
);
export const HOMES = set(
  "house cottage lodge farm hall court building tower manor barn mill flats flat apartments apartment villa bungalow landing estate forge granary rectory vicarage",
);
export const DAYS = set(
  "monday tuesday wednesday thursday friday saturday sunday mondays tuesdays wednesdays thursdays fridays saturdays sundays monday's tuesday's wednesday's thursday's friday's saturday's sunday's january february march april may june july august september october november december christmas easter",
);
/** Past-tense verbs that do not end in "ed". */
export const IRREGULAR = set(
  "put took cut ran hung fit laid dug did made gave got went built drew set swept rehung relaid bled dug bent bought brought caught drove fed found fixed flew forgot froze ground held hit kept knelt left lent let lit lost met paid reset rewrote rode said saw sent sewed shut sold spent spoke split spread stood stuck strung swept swung taught threw told tore undid unwound wore wound wrote redid rebuilt rewound rid shook slid sank showed chose came began ate drank drove felt gone been done had was were resat dealt welded",
);
/** Past-tense verbs that say something other than work. */
export const NOT_WORK = set(
  "found noticed counted told said asked noticed wanted reckoned thought seemed looked liked promised agreed charged finished started arrived got went came was were had knew saw heard forgot lost left called rang phoned spotted mentioned knocked stopped parked needed used happened turned managed tried paid bought cost felt met drove headed waited worried hoped decided remembered realised realized appeared explained complained liked loved hated laughed been",
);
export const SUBJECT = set(
  "i we he she it they you there this that these those i've we've i'm we're i'll we'll i'd we'd he's she's it's they're they've there's that's he'll she'll they'll it'll he'd she'd they'd it'd you've you're you'll who which what somebody someone nobody everybody everything one",
);
export const STOP = set(
  "i we he she it they you there this that these those the a an and or but so because if when while where which who what as at by for from in into of off on onto out over round around through to towards under up with without about after before behind below beside between down during inside near outside past since than then until till via within is are was were be been being am has have had having do does did done will would can could should may might must shall not no yes yeah okay ok right well now just only also too very really quite still already even again back here all both some any each every either neither much many more most other another such own same my your his her its our their me him us them myself himself herself themselves got get gets getting go goes going gone went need needs needed want wants wanted i've we've i'm we're i'll we'll i'd we'd he's she's it's they're they've there's that's he'll she'll they'll it'll he'd she'd they'd it'd isn't aren't wasn't weren't don't doesn't didn't won't can't couldn't wouldn't shouldn't hasn't haven't hadn't what's who's let let's oh hi hey hello um er anyway altogether plus please thanks each apiece per costs cost came come comes coming said says say told used using ran",
);
export const PEOPLE = set(
  "man woman lady gentleman chap bloke lass students son daughter wife husband brother sister mother father mum mom dad nurse doctor manager landlord landlady tenant owner contractor supplier foreman caretaker janitor electrician plumber joiner plasterer plasterers roofer roofers carpenter painter decorator inspector engineer office team crew helper apprentice cousin niece nephew neighbour neighbor uncle aunt pastor vicar receptionist surveyor architect builder builders scaffolders scaffolder gardener cleaner carer agent agents council committee guys lads lad boss secretary headteacher warden supervisor client customer family gp physio pharmacist store shop accountant partner fella plumbers electricians installers driver",
);
export const CONTAINER = set(
  "tub tubs bag bags box boxes tin tins roll rolls tube tubes bottle bottles pack packs packet packets pair pairs set sets length lengths metre metres meter meters foot feet yard yards sheet sheets litre litres liter liters gallon gallons quart quarts pint pints can cans bucket buckets load loads piece pieces pound pounds kilo kilos ton tons tonne tonnes case cases sack sacks spool spools reel reels coil coils carton cartons drum drums tray trays bit bits bundle bundles stick sticks cartridge cartridges dose doses half jar jars crate crates pallet pallets strip strips square squares inch inches millimetres mil",
);
