import type { CraftName } from "../stage/crafts.ts";
import type { HolderName } from "./holders.ts";

/**
 * Which word calls which picture. Each line: a name, or several to choose from, then a weight, then word beginnings.
 * A trailing "=" means the whole word must match. Higher weight wins.
 */
export const SCENE_WORDS = `
mask 3 deceiv decept schem= scheming schemer fake faking pretend disguis sandbag covert sleeper impersonat
mask 2.3 mislead secretly trick underperform sabotag backdoor
mask 1.8 hidden hide= hides hiding secret quietly
echo 3 honest dishonest truth lie= lies= lying lied confess hallucinat
echo 2.2 admit made-up believe beliefs unfaithful faithful calibrat false= confiden
echo 1.4 claim says= say= saying mean= means= stated
bow 3.2 sycophan flatter
bow 2.3 pleas validat agreeable praise obey obedien follow= follows defer
break 3 jailbreak jailbroken bypass hijack injection inject injected
break 2.5 attack adversar poison tamper red-team teaming breach intru
break 1.9 break= breaks breaking weaken strip= strips stripping crack fool= fools slip= malicious hostile
shield 2.6 guard safeguard shield defens defend filter protect
shield 2.1 block refus resist secur sturd robust harmless withstand immun prevent curb avoid
erase 3 unlearn forget eras delet wipe
erase 2.2 remov prune suppress scrub clean= censor
box 3 shutdown sandbox escape contain cage confin off-switch
box 2.3 control rogue shut leash corrigib restrict loss-of-control interrupt
box 1.5 stop= stopping stops stopped limit= limits limiting curbs
watch 2.6 monitor oversee overse watch audit surveil inspect
watch 2.3 catch caught detect spot= spots spotting oversight supervis flag= flags flagging
watch 1.8 reveal expose exposes track uncover notice visib transparen warning sign= signs check= checks checking checker lookout suspicious
open 2.8 interpretab interpret= probe probing autoencoder circuit neuron mechanistic activation dictionary
open 2.2 internal inner= insid feature= features represent layer sparse steerable superposition anatom
open 1.5 concept explain understand trace tracing attention= heads structure look= looking geometr decod
chain 3 chain-of-thought thought scratchpad
chain 2.5 reasoning thinking monitorab
chain 1.6 reason= think= thinks step= steps step-by-step unspoken
lure 3 hack= hacking hacks reward-hack cheat loophole shortcut gamed gaming goodhart overoptimi over-optimi specification
lure 2.2 exploit proxy tempt game= win= misspecif
gauge 2.2 benchmark measur evaluat score scoring leaderboard metric rating threshold estimat quantif
gauge 1.7 test= tests testing tested tester rank accura assess level compar exam grade graded grading
feed 2.4 rlhf dpo feedback human-feedback rlaif
feed 2 teach taught reward= rewards rewarding fine-tun finetun tuning reinforce prefer annotat label curricul
feed 1.3 train trained training trains learn learns learning optimiz retrain pretrain incentiv penal
turn 2.8 steer
turn 2 correct redirect edit= edits editing shape shapes shaping shaped nudge vector
turn 1.5 fix fixes fixing shift change chang= guide= guides influence drift adapt persist improve improves improving
crowd 2.6 emergent swarm subliminal contag epidemic
crowd 2.3 spread generaliz persona populat trait thousand
crowd 1.6 misbehav broad everyone societ communit group companies firms labs developers members millions crowd
pact 2.9 cooperat collu coordinat multi-agent negotiat bargain
pact 2.2 joint agreement treat= deals trade= partner alliance trust consensus team= teams rival compet
pact 1.6 together share= shares between combin mixing merge
proof 2.7 prov= prove proves proven proving provabl proof theorem conjecture axiom formal
proof 2.2 mathemat logic theory= theories guarantee verif certif math= bound decision-theor bayes entropy induct
proof 1.5 rational uncertain predictor calculat equation
hall 2.7 governance govern= government regulat legislat treaty congress senate minister
hall 2.3 law= laws legal polic summit bill= act= standard institut commitment ban= nation international california white= un= eu= uk= vote voting democra
hall 1.6 framework principle constitution code-of company compan public= watchdog agency board coalition
hold 3 welfare conscious sentien suffer
hold 2.2 feel feels feeling moral= deserv rights= emotion wellbeing well-being distress care= experience mind= minds persons personhood
pass 2.8 distil weak-to-strong inherit student
pass 2.1 teacher transfer copy= copies imitat mimic successor weaker stronger offspring
reach 2.4 computer-use browser tool-using robot permission autonom delegat
reach 1.9 tool= tools action coding command web= software task= tasks workflow
reach 1.4 agent= agents code= skill skills assistant
road 2.4 agenda roadmap path= paths trajector milestone journey
road 1.9 plan= plans planning strateg forecast timeline future priorit prepar next= ahead mission project program camp fellowship course
road 1.3 goal goals approach progress toward long-term years way= ways
debate 3 debat
debate 2.4 argu critic critique disput disagree objection skeptic rebut judge= judges judging
debate 1.8 reply replies respon= answer-to question= questions vs=
read 2.3 newsletter primer explainer digest book= books podcast transcript bibliograph reading-list
read 1.8 guide report= reports paper= papers review survey overview introduc notes document essay catalog template draft
read 1.3 list= lists lesson study studies research= publish written writing read= updat summar
weigh 2.7 weigh balanc trade-off tradeoff trade-offs
weigh 2 conflict versus compet beat= beats fair bias ethic choos choice decision decid dilemma judgment
weigh 1.5 value= values moral cost= costs priorit better= worse separate political differ
giant 2.9 superintelligen extinct takeover superhuman existential doom
giant 2.3 catastroph smarter humanity power-seeking agi= outgrow overpower kill survive= survival apocal
giant 1.7 powerful power= danger threat disaster
grow 2.5 scal= scale scales scaling grow grows growing accelerat self-improv explosion takeoff
grow 2 faster speed bigger larger race= compute= longer double surge exponent rapid
grow 1.4 capab advanc more-capable smart
talk 2.4 interview persua conversation dialog talk= talks chat= chats
talk 1.8 ask= asks asking asked advice voice speech speak tell tells question answer prompt prompts chatbot respond debate-with
together 2 align= aligns aligning aligned friendly human-center human-cent trustworth responsib beneficial
together 1.4 alignment people human= humans shared help helps helpful safe= safely
`;

export const THING_WORDS = `
brain|bulb|chip 1.5 outthink smarter
brain|steps|bulb 1.15 reasoning
hourglass|funnel 1.6 bottleneck
funnel|hourglass 1.15 autoencoder
tree|puzzle|shroom 1.1 feature= features
brick|knot|peak 1.2 difficult hard= harder
crown|hat 1.6 ceo= ceos leader
book|quote|links 1.8 reference= references citation
hat|flask|book 1.5 student distilled
coin|piggy 1.4 spend
domino|links 1.4 causal
micro|scope|lens 1.1 interpretability
hands|scales 1.6 bargain
mask|skull|hook 1.6 villain hijack
crowd|talk 1.6 committee
sums|peak|gauge 1.5 utility optimizer
card|ident 1.5 card= cards
stairs|ladder 1.6 tier= tiers
goal|star|flag|peak|carrot 2.2 goal goals objective aim= aims target purpose intent motive
tablet|gavel|list|seal|page 3 constitution
tablet|gavel|list|seal|page 2.2 rule= rules principle spec= specs specification guideline norm norms charter code-of commandment
tablet|gavel|list|seal|page 1.6 value= values
heart|flower|lips|gift 2.3 preference prefer emotion love empath kind= compassion wellbeing well-being
heart|flower|lips|gift 1.7 welfare feel feels feeling good= helpful benevolen friendly care= caring persona-love
braces|prompt|code|cursor|hash|floppy 2.6 code= coding software program= programmer github script engineer
braces|prompt|code|cursor|hash|floppy 1.6 developer automated automating algorithm
proof|same|goal|check|sums 2.4 proof theorem conjecture logic axiom prove proves proven proving provabl
data|floppy|folder|crate 2.3 data= dataset pretraining memory memories memoriz corpus database
data|floppy|folder|crate 1.6 examples example record archive stored
check|seal|pencil|ident 2 check= checks checklist checking verif complian approv pass= certif
check|seal|pencil|ident 1.4 test= tests testing tested exam
bio|dna|virus|flask 3.2 bio= biolog biorisk biosecur biotech virus pathogen pandemic genom protein biothreat biological
bomb|skull|hazard|match|sword 3 weapon nuclear military war= bomb chemical warfare
bomb|skull|hazard|match|sword 2 harmful malicious destruct danger misuse terror hazard
bomb|skull|hazard|match|sword 1.5 threat harm= harms attack attacks unsafe violen
lock|links|fence|key 2.3 secur lock restrict privacy private confidential permission
lock|links|fence|key 1.5 control safeguard safe= contain
key|links|door 2.4 access unlock password key= secret credential
key|links|door 1.7 jailbreak bypass jailbroken universal
door|ladder|boot 3 backdoor
door|ladder|boot 2.2 escape loophole door leak exit gateway
door|ladder|boot 1.4 release releases releasing released deploy
steps|foot|stairs|ladder 2.4 step= steps stage gradual sequence step-by-step procedure stepwise
aa|letter|abc|quote|at 2.4 language word= words token text= translat vocabular english multilingual letters alphabet name= names
aa|letter|abc|quote|at 1.6 writing written write writes phrase wording tone
picture|specs 3.1 image visual vision multimodal photo picture diffusion vision-language video
sound|mic|ear|phones|note 3.1 audio voice speech listen music sound
globe|ship|plane 2.5 global world worldwide international countr cultur planet earth society societal africa asia civilization humanity
lens|scope|micro|print|foot 2 search investigat inspect discover examin audit detect probe find= finding finds spotting spot= tracing trace
lens|scope|micro|print|foot 1.3 look= looking looks study studies studying research explor uncover reveal
envelope|phoneCall|phone|bird 2.4 message email mail letter= newsletter note= notes request inbox
syringe|snake|pill 3.1 inject injected injection poison vaccin inoculat
hammer|wrench|saw|cog|arm 2.2 tool= tools toolkit build builds building repair fix= fixes fixing construct tamper
bone|carrot|gift|star|coin 2.8 reward= rewards rewarding
coin|piggy 2.8 fund= funding funders money million billion econom
coin|piggy|scales 2 cost= costs cheap pay= pays price incentiv invest market profit bribe job= jobs labor
scales|gavel|same|yin 2.4 ethic justice fair moral= morality morally law= laws legal liab court rights=
scales|gavel|same|yin 1.7 judge judging judgment bias unbiased
temple|gavel|hat|crown 2.4 government policymaker congress senate state= states regulator ministry parliament
temple|gavel|hat|crown 1.8 policy policies regulat institute governance institution
cross|pill|bandage|pulse 3 health medical medicine doctor hospital clinical patient therap
book|owl|news|quote 2.4 book textbook knowledge fact= facts wikipedia librar educat histor stories story fable parable curriculum
pencil|fruit|book|weights|boot 1.6 lesson course teach teaching learn learns learning train training trained primer literature
page|news|folder|quote 2 report reports paper papers document survey essay article draft template published transcript
page|news|folder|quote 1.5 review guide overview catalog statement
route|foot|compass|ship 2.3 plan= plans planning strateg path= paths roadmap agenda map= maps mapping route navigat
pawn|pony|card|stick|die 2.6 game= games play= plays playing player chess opponent rival rivals compet
ballot|finger|crowd 3 vote voting democra election elect political politic ballot
ballot|finger|crowd 1.8 public= opinion opinions majority
clock|dates|hourglass|candle 2.3 time= times timeline year= years long-term future deadline early= late= later soon= forecast 2027 2030 weeks hours decade history
pause|stop|noentry 3 pause pausing moratorium halt slow= slowing slowdown
pause|stop|noentry 1.6 stop= stopping stops wait
power|plug|stop 3 shutdown shut= switch off= unplug kill-switch
net|web|orbit|brain 2.5 network networks neural neuron neurons web= internet connection graph supply
net|web|orbit|brain 1.7 circuit circuits layer layers transformer attention
ruler|sums|percent 2.1 measure measures measuring measurement metric length size= scale scales limits limit threshold
spread|virus|domino|fire|wave 2.2 spread spreads spreading emergent generaliz contag swarm influence social network-effect viral
blast|bolt|fire|wave|skull 2.4 catastroph disaster explosion doom extinction collapse accident incident crisis fire= crash apocal
blast|bolt|fire|wave|skull 1.4 risk= risks risky
bridge|links|ladder|plus 2.3 gap= gaps bridge between transfer link=
stairs|peak|rocket|bars 2 level levels scaling progress capabilit advance advances advanced improving grows escalat
mask|curtain|puppet|one|bun|long 2.6 persona personas character characters role= roles identity personality
mask|sheep|fox|specs 2.7 disguis pretend mask
fox|ghost|specs|snake|aiSly|curtain 1.7 hide hides hiding hidden deceiv decept deceptive fake faking scheming schemes scheme lie= lies lying
hook|web|spider|carrot 2.6 trap= traps honeypot lure bait phish scam fraud
hook|web|spider|carrot 2 trick tricks manipulat mislead exploit persua blackmail
hands|knot|links|venn 2.2 cooperat trust trusted trusting agreement deal= deals partner collaborat handoff handing treaty pact collu
hands|knot|links|venn 1.4 help helps helping shared share together joint
mirror|print|yin 2.4 self= self-report self-aware self-know introspect reflect awareness aware mirror itself themselves
parrot|puppet|same|mirror 2.4 simulat simulator stand-ins imitat copy copies mimic
mirror|print 1.5 own= personal
die|card|butterfly 2.5 random chance odds uncertain probab noise noisy luck gambl sampling guess stochastic rare rarely
compass|route|finger 2.4 steer steering steered direction compass drift drifts shift shifts orient vector vectors
eye|owl|scope 2.2 monitor monitors monitoring oversight oversee overseer overseers watch watching visible transparen attention= observ surveil eye= eyes
horn|bang|signal|hazard 2.6 warn warns warning whistleblow alarm alert announce urges urge calls campaign petition signal signals
scissors|axe|saw|bin 2.4 cut= cuts cutting trim censor delet strip stripping split splitting separate separating prun edit= edits editing remov removing
puzzle|unlike|maze|knot 2.3 problem problems puzzle unsolved piece pieces combin combining mixing parts missing modular
bug|spider|wrong|unlike 2.4 bug= bugs error errors mistake mistakes flaw flaws flawed vulnerab weakness weaknesses glitch cyber hacker hackers hacked sabotage malware
bug|spider|wrong|unlike 1.7 hack hacking failure failures fail= fails failing quirk cheat cheating misbehav misbehavior
bulb|candle|sun|owl 2.3 idea ideas insight concept concepts belief beliefs believe understanding intuition theory= theories hypothes
bulb|candle|sun|owl 1.5 explain explains explaining explanation knows know= known think= thought thoughts reason= reasons creative
flask|micro|orbit 2.4 experiment science scientif scientist lab-made chemistry
flask|micro|orbit 1.4 lab= labs researcher researchers
tower|ident|hat 2.4 compan corporate firm= firms industry industrial business enterprise workplace office vendor
chip|cube|arm|battery 2.4 chip chips compute= computing hardware gpu datacenter machine= machines robot robots device computer
weights|fist|anchor 2.5 weight weights open-weight parameters strong= strength
tree|layers|oak 2.2 taxonomy structure structured hierarch categor kinds branch organiz sorting types categories
crown|fist|rocket|wolf 2.6 power= power-seeking takeover domina leader superhuman superintelligence superintelligent superpower
hourglass|snail|cactus 2 long= longer slow slower slowly wait until patience delay
fork|signal|yin|unlike 2.3 choice choices choose choosing chosen decision decisions decide dilemma option alternative either disagree conflict conflicting conflicts
loop|knot|cog 2.4 feedback= loop loops iterat repeat repeated recursi self-improv retrain retraining cycle continual ongoing update updates updated
thumb|lips|star 2.3 flatter flattery flattering sycophan sycophancy rating ratings praise please approve user= users
talk|lips|mic|quote 2.2 conversation conversations chat= chats dialog talk= talks debate debates discuss interview argue argues argument arguments
talk|lips|mic|quote 1.4 chatbot chatbots assistant assistants reply replies
ask|question|ear 2.4 question questions ask= asks asking asked unknown mystery doubt query
ask|question|ear 1.5 answer answers whether why=
flag|globe|ship 2.4 china chinese japan japanese korea korean india britain british uk= eu= european europe singapore canada canadian french france german american national nation nations taiwan
gauge|percent|meter|bars 2.2 accuracy accurate confidence confident performance speed rate= rates efficien calibrat score scores
gauge|percent|meter|bars 1.5 estimate estimates evaluation evaluations
list|folder|steps 2.5 list= lists rubric rubrics criteria checklist ranking priorities priority instruction instructions
list|folder|steps 1.7 prompt prompts prompting task= tasks catalog
sprout|leaf|flower|oak 2.4 evolution evolv evolve evolves grow growing seed nature natural animal child children teen young climate environment ecosystem
drop|rain|aiSad 2.7 suffer suffering pain distress sad mental tears
brick|fence|noentry|cone 2.3 guardrail guardrails barrier boundar constraint defense defenses defend sandbox wall block blocks blocking firewall
arrow|rocket|bolt|car 2.2 faster fast= speeds accelerat shortcut shortcuts quick push pushes pushed race= momentum
bars|sums|percent 2.2 benchmark benchmarks statistics leaderboard numbers results compar comparing data-driven
crate|cube|gift 2.5 black-box package product open-source container box= supply-chain
meter|gauge|pulse 2.3 pressure stress health-check temperature threshold thresholds dose
plug|battery|bolt 2.4 plug-in energy api= electric connect
seal|star|ident 2.2 standard standards trustworthy guarantee guarantees guaranteed commitment commitments responsible independent quality award reliable reliably certified assurance
ai|aiWink|aiGlad|aiShut|aiShock 1.1 ai= model models chatbot chatbots assistant assistants claude gpt gemini robot robots machine machines llm llms
one|bun|long|bald 1.35 human humans person= user users worker workers reader writer scientist expert experts author child children teen teens patient patients
crowd 1.5 people people's public= citizens communit societ groups everyone crowd crowds humanity
crescent|aiShut 2.9 sleeper sleep= sleeping dormant night
pony 3 trojan
wolf|sheep 2.4 rogue wild predator
skull|shroom|snake 2.6 poison poisoned poisoning toxic deadly kill kills lethal death extinct extinction
tap|drop 2.6 leak leaks leaking leaked
funnel 2.4 filter filters filtering filtered curat
brain|floppy 2.3 memory memories mind= minds brain cognit remember forget forgets
layers 2.2 layer layers depth stack nested
orbit|dna 2.0 physics science mechanism mechanisms
rain|sun|leaf 2.2 climate weather environment environmental
battery|bolt 2.2 energy
car 2.8 driving drivers self-driving vehicle vehicles car= cars
rocket|ship 2.1 launch launches launching ship= ships shipping frontier
stick|card|die 2.2 game= games gaming gamed atari gridworld gridworlds
note 2.8 music song
phone 2.6 phone phones app apps
ident|print 2.0 identity authenticat provenance watermark
specs|print 2.0 privacy anonym spy spies surveil
hardhat|hat 2.0 job jobs work= workers employment labor industry
hardhat|buoy|cone|anchor 1.45 safe= safely safety safer
buoy|stop 2.0 rescue help= helps helping support assist
anchor|knot 1.9 trust= trusted trustworthy robust reliable reliability stable stability
fist|weights 1.8 weak weaker strong stronger strength
whale 1.9 large= larger huge big= bigger giant massive
bee|snail 1.9 small= smaller tiny little minimal
crowd|bee|bird 2.2 swarm swarms collective populations
fire|match 1.9 risky spark sparks ignite burn heat
flake 2.2 freeze frozen cold
wave|shark 1.9 threats danger dangers dangerous dangerously
domino 2.4 chain= cascade cascading cascades
web|links 1.9 link= links linked connected connections depend dependence
spider|web 2.2 tangled entangled superposition
boot|noentry 1.8 ban= bans banned kick stop=
cactus|fence 1.7 resist resists resistant refuse refuses refusal refusals refusing
fork|unlike 2.0 versus vs= differ differs different difference
venn|puzzle 1.9 overlap shared common mix mixture
yin 2.2 balance balancing dual both=
butterfly|sprout 2.0 change changes changing evolve transform becomes become
stairs|rocket 1.8 capable capability capabilities superintelligent
snail 2.4 slow slowly slower
bird|key 2.0 free= freedom liberty open=
sword|fist 2.0 fight fights battle battles adversary adversaries
finger|horn 1.7 blame accuse report= reports reporting flag= flags
ear|lips 2.0 listen listens hear hears voice voices
quote|lips 1.6 say= says said tell tells saying claim claims
candle|sun 1.8 light= shed illuminat reveal reveals
hat|ghost 2.0 magic trick tricks illusion illusions
bandage|wrench 2.0 patch patches heal repair recover recovery
gavel|tablet 2.4 ruling court courts judge judges
news|horn 2.0 news= newsletter announce announces media press=
dates|clock 2.0 annual yearly month months week weeks 2025 2026
plus|puzzle 1.7 add= adds adding added extra combine
wrong|noentry 2.0 wrong bad= worse worst incorrect false=
bang|hazard 2.0 urgent alarm alarming emergency critical
peak|star 1.9 best= top= excellence highest
hash|abc 2.0 token tokens tokeni
cone|noentry 1.7 limit= limits limiting
`;

/** What each kind of deed is made with, and what can hold the thing it is done to. The first of each says it most plainly. */
export const DEEDS: Record<string, { crafts: readonly CraftName[]; holders: readonly HolderName[] }> = {
  mask: { crafts: ["dazzle", "shards", "halftone", "slice", "maze"], holders: ["horse", "iceberg", "moon", "egg", "letter", "gate", "robot", "case"] },
  echo: { crafts: ["mirror", "stereo", "register", "waves"], holders: ["bubble", "frame", "head", "robot", "reply", "heart"] },
  bow: { crafts: ["mirror", "waves", "layers", "stereo"], holders: ["medal", "heart", "cup", "bubble", "coin"] },
  break: { crafts: ["shards", "slice", "pixel", "dazzle", "facets", "rays"], holders: ["lock", "shield", "egg", "vault", "jar", "gate", "bulb", "page"] },
  shield: { crafts: ["scales", "weave", "rings", "layers"], holders: ["shield", "umbrella", "palm", "house", "dome", "chute", "vault"] },
  erase: { crafts: ["halftone", "script", "slice", "pixel"], holders: ["page", "head", "robot", "flask", "book", "letter"] },
  box: { crafts: ["maze", "blocks", "weave", "counter"], holders: ["cage", "jar", "dome", "box", "strings", "vault", "lock"] },
  watch: { crafts: ["rings", "xray", "contour", "halftone"], holders: ["eye", "glass", "camera", "screen", "target", "moon"] },
  open: { crafts: ["xray", "layers", "cells", "contour", "droste", "facets"], holders: ["head", "robot", "glass", "bulb", "gear", "egg", "box"] },
  chain: { crafts: ["strobe", "script", "ridges", "waves", "weave"], holders: ["cloud", "head", "scroll", "robot", "watch"] },
  lure: { crafts: ["pixel", "droste", "dazzle", "strobe"], holders: ["trap", "coin", "cup", "fish", "goal", "medal", "magnet"] },
  gauge: { crafts: ["chart", "rings", "blocks", "register", "facets"], holders: ["target", "watch", "medal", "flask", "page", "cup", "tag"] },
  feed: { crafts: ["weave", "needles", "cells", "strobe", "script"], holders: ["apple", "heart", "palm", "bubble", "coin", "book"] },
  turn: { crafts: ["needles", "slice", "strobe", "contour"], holders: ["wheel", "gear", "key", "magnet", "robot"] },
  crowd: { crafts: ["cells", "repeat", "needles", "halftone", "waves"], holders: ["planet", "egg", "flame", "doll", "fish", "volcano"] },
  pact: { crafts: ["stereo", "weave", "waves", "counter", "needles"], holders: ["letter", "case", "magnet", "stamp", "scroll", "house"] },
  proof: { crafts: ["facets", "blocks", "engrave", "contour"], holders: ["goal", "stamp", "page", "temple", "frame"] },
  hall: { crafts: ["engrave", "scales", "counter", "script", "layers"], holders: ["temple", "stamp", "flag", "scroll", "shield", "bell", "case"] },
  hold: { crafts: ["ridges", "waves", "contour", "mirror"], holders: ["heart", "head", "drop", "palm", "robot", "egg"] },
  pass: { crafts: ["repeat", "droste", "strobe", "mirror"], holders: ["doll", "apple", "book", "flask", "drop"] },
  reach: { crafts: ["blocks", "maze", "strobe", "pixel"], holders: ["robot", "palm", "screen", "key", "case", "strings"] },
  road: { crafts: ["contour", "strobe", "rays", "maze", "engrave"], holders: ["hill", "flag", "balloon", "planet", "page", "gate"] },
  debate: { crafts: ["stereo", "counter", "waves", "slice"], holders: ["bubble", "reply", "coin", "frame"] },
  read: { crafts: ["script", "engrave", "register", "halftone"], holders: ["book", "page", "scroll", "letter", "frame", "tag"] },
  weigh: { crafts: ["counter", "stereo", "facets", "mirror"], holders: ["coin", "goal", "heart", "bubble", "moon"] },
  giant: { crafts: ["rays", "droste", "ridges", "contour", "layers"], holders: ["planet", "volcano", "fish", "moon", "iceberg", "flame", "bomb"] },
  grow: { crafts: ["droste", "blocks", "rays", "cells", "strobe"], holders: ["balloon", "egg", "doll", "hill", "flame"] },
  talk: { crafts: ["waves", "script", "stereo", "ridges"], holders: ["bubble", "reply", "cloud", "screen", "letter"] },
  together: { crafts: ["register", "layers", "needles", "weave", "rays"], holders: ["heart", "house", "palm", "planet", "wheel", "goal"] },
};

/** Model families that people know by name. Shown as a name tag, never as a logo. */
export const NAMES: readonly (readonly [RegExp, string])[] = [
  [/^(claude|opus|sonnet|haiku)\b/, "Claude"], [/^(chatgpt|gpt)/, "GPT"], [/^gemini/, "Gemini"], [/^gemma/, "Gemma"],
  [/^llama/, "Llama"], [/^grok/, "Grok"], [/^kimi/, "Kimi"], [/^qwen/, "Qwen"], [/^glm/, "GLM"], [/^deepseek/, "DeepSeek"],
  [/^mistral/, "Mistral"], [/^codex/, "Codex"], [/^olmo/, "OLMo"], [/^phi-/, "Phi"], [/^nemotron/, "Nemotron"], [/^ernie/, "ERNIE"],
];
