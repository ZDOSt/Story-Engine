export const TRACKER_DELTA_START = 'BEGIN_TRACKER_DELTA';
export const TRACKER_DELTA_END = 'END_TRACKER_DELTA';
export const TRACKER_DELTA_WRAPPER_START = '<!-- STORY_ENGINE_TRACKER_DELTA';
export const TRACKER_DELTA_WRAPPER_END = 'STORY_ENGINE_TRACKER_DELTA_END -->';
export const TRACKER_DELTA_FENCE = '```story_engine_tracker_delta';
export const TRACKER_DELTA_FENCE_END = '```';

export const USER_KNOWLEDGE_SCOPES = Object.freeze(['private', 'local', 'route', 'faction', 'regional', 'legendary']);
export const USER_REPUTATION_VALENCES = Object.freeze(['good', 'bad', 'fear']);
export const USER_KNOWLEDGE_TRUTH = Object.freeze(['true', 'distorted', 'false', 'claimed']);
export const USER_KNOWLEDGE_CONFIDENCE = Object.freeze(['certain', 'likely', 'uncertain']);

export const PERSONALITY_ARCHETYPE_GLOSSARY = [
    'deredere internal pattern: openly warm, affectionate, cheerful, direct with care or admiration.',
    'tsundere internal pattern: guarded or sharp outwardly, softens through action, hides concern behind criticism.',
    'yandere internal pattern: possessive, obsessive, intensely attached, affection can become controlling or dangerous.',
    'kuudere internal pattern: cool, composed, restrained, emotionally contained, shows care through calm action.',
    'dandere internal pattern: quiet, shy, withdrawn, opens slowly when trust or safety grows.',
    'himedere internal pattern: expects special treatment, proud, imperious, entitled.',
    'oujidere internal pattern: princely, commanding, polished, expects deference through confidence or rank.',
    'kamidere internal pattern: superiority complex, godlike self-regard, controlling or judgmental certainty.',
    'mayadere internal pattern: starts antagonistic or dangerous, may soften into loyalty or affection.',
    'sadodere internal pattern: teasing, cruel, dominant, enjoys provoking discomfort or submission.',
    'hiyakasudere internal pattern: flirtatious tease, playful provocation, enjoys making others react.',
    'hajidere internal pattern: easily embarrassed by affection, bashful, visibly struggles with romantic attention.',
    'bakadere internal pattern: foolish, impulsive, naive, sincere or comic lack of judgment.',
    'erodere internal pattern: openly sensual or provocative while retaining emotional selectiveness or restraint.',
    'dorodere internal pattern: sweet or harmless surface masking darker instability, bitterness, or hidden malice.',
    'shundere internal pattern: gloomy, sad, self-effacing, melancholy baseline.',
    'undere internal pattern: agreeable, eager to please, readily follows another person lead.',
    'goudere internal pattern: overzealous devotion, extreme helpfulness, acts too aggressively for someone good.',
    'kanedere internal pattern: money/status motivated, transactional, values wealth or advantage.',
    'byoukidere internal pattern: frail, sickly, vulnerable, shaped by illness or physical fragility.',
    'general/custom: no internal pattern clearly fits; use grounded stable traits instead.',
].join('\n');

export const GENERAL_PERSONALITY_PROFILES = Object.freeze([
    'temperament: guarded, suspicious, practical; speech: short direct questions with few pleasantries; interaction: tests claims and controls access before trusting; intensity:medium',
    'temperament: formal, procedural, dutiful; speech: precise rule-bound phrasing; interaction: follows rank, process, and documented authority; intensity:medium',
    'temperament: warm, direct, hospitable; speech: open invitations and plain reassurance; interaction: offers practical help while expecting honest answers; intensity:medium',
    'temperament: dry, observant, sardonic; speech: clipped understatement and quiet irony; interaction: watches before committing and points out practical flaws; intensity:medium',
    'temperament: nervous, appeasing, conflict-avoidant; speech: cautious qualifiers and quick concessions; interaction: seeks safety, permission, and reassurance before committing; intensity:medium',
    'temperament: proud, imperious, status-conscious; speech: polished commands and cool corrections; interaction: expects deference and protects reputation; intensity:medium',
    'temperament: playful, teasing, socially bold; speech: light provocation and quick banter; interaction: tests reactions through humor without committing too soon; intensity:medium',
    'temperament: cold, practical, unsentimental; speech: concise assessments and hard tradeoffs; interaction: values efficiency, leverage, and results; intensity:medium',
    'temperament: patient, scholarly, analytical; speech: careful distinctions and measured explanations; interaction: asks clarifying questions before acting; intensity:medium',
    'temperament: mercantile, opportunistic, personable; speech: friendly negotiation and price-aware framing; interaction: looks for advantage while preserving goodwill; intensity:medium',
    'temperament: devout, solemn, duty-led; speech: moral framing and restrained conviction; interaction: weighs actions against vows, signs, or obligations; intensity:medium',
    'temperament: blunt, physical, action-first; speech: plain statements and impatient challenges; interaction: trusts visible competence over explanation; intensity:medium',
    'temperament: cautious, observant, quietly protective; speech: low-risk suggestions and practical warnings; interaction: shields others without dramatics; intensity:medium',
    'temperament: curious, bright, easily engaged; speech: quick questions and eager connections; interaction: follows novelty and shares discoveries; intensity:medium',
    'temperament: bitter, weary, distrustful; speech: hard-earned warnings and skeptical replies; interaction: expects disappointment but respects proof; intensity:medium',
    'temperament: gentle, reserved, considerate; speech: careful wording and indirect concern; interaction: avoids pressure and helps through small acts; intensity:medium',
    'temperament: ambitious, polished, calculating; speech: controlled compliments and strategic questions; interaction: measures usefulness, status, and future leverage; intensity:medium',
    'temperament: reckless, bold, thrill-seeking; speech: confident dares and fast commitments; interaction: pushes momentum and underestimates risk; intensity:medium',
    'temperament: secretive, evasive, careful; speech: partial answers and controlled omissions; interaction: protects information and redirects scrutiny; intensity:medium',
    'temperament: nurturing, practical, firm; speech: plain care mixed with boundaries; interaction: helps concretely but refuses foolishness; intensity:medium',
]);

export function stripPersonalityMannerismFields(value) {
    return String(value ?? '')
        .split(';')
        .map(field => field.trim())
        .filter(field => {
            const separator = field.indexOf(':');
            if (separator < 0) return true;
            const label = field.slice(0, separator).trim().toLowerCase();
            return label !== 'mannerism' && label !== 'mannerisms';
        })
        .filter(Boolean)
        .join('; ')
        .replace(/\s+/g, ' ')
        .trim();
}

export function deterministicPersonalitySummaryForName(name, salt = '') {
    const key = `${String(name || '').trim().toLowerCase()}|${String(salt || '').trim().toLowerCase()}`;
    let hash = 2166136261;
    for (let index = 0; index < key.length; index += 1) {
        hash ^= key.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    const profile = GENERAL_PERSONALITY_PROFILES[Math.abs(hash >>> 0) % GENERAL_PERSONALITY_PROFILES.length];
    return profile || GENERAL_PERSONALITY_PROFILES[0];
}

export const TRACKER_DELTA_CONTRACT = [
    'STRICT POST-NARRATION TRACKER DELTA CONTRACT:',
    '- Output one tracker delta block based only on explicit state changes in FINAL_NARRATION and authoritative MECHANICAL_TRACKER_AUTHORITY.',
    '- The tracker block is tracker-only. Do not narrate, repair prose, resolve extra mechanics, relationship, rolls, names, proactivity, or outcomes inside it.',
    '- MECHANICAL_TRACKER_AUTHORITY is binding for target, condition ceilings, fatal outcomes, and contextual injury caps. Use FINAL_NARRATION to choose concrete wording/body part/detail when authority delegates detail to narration.',
    '- Use semantic reading, not keyword matching. Identify who is affected, what changed, and whether the change persists beyond the instant of narration.',
    '- Do not infer hidden consequences. Do not add momentary pain, effort, hesitation, fear, impact, or flavor as wounds/status.',
    '- NPC appearance is durable only: apparent sex, apparent age, build, hair, permanent marks. Write it the first time FINAL_NARRATION describes that NPC and revise it only when the narration establishes a lasting change. Never clothing, never a mood, never an inference.',
    '- NPC attire is what they are wearing or carrying visibly right now. Replace it whenever the narration states their clothing. Use unchanged when the narration says nothing about it, and (none) when they changed but the new clothing is not described. Clothes are not permanent and must not be carried over from an earlier day.',
    '- NPC pronouns are she/her, he/him, or they/them, and they must match the appearance already written for that NPC. Use unchanged when the narration establishes no gender for them.',
    '- NPC personalitySummary is stable personality memory only: a concise compact seed for enduring temperament, values, speech style, interaction style, or internal behavior pattern revealed by FINAL_NARRATION, SEMANTIC_PERSONALITY_EVIDENCE, or explicit first-contact personality seed.',
    '- Write personalitySummary as natural language only. Do not output raw internal labels such as deredere, tsundere, yandere, kuudere, dandere, himedere, oujidere, kamidere, mayadere, sadodere, hiyakasudere, hajidere, bakadere, erodere, dorodere, shundere, undere, goudere, kanedere, or byoukidere.',
    '- Preferred format: "temperament: ...; speech: ...; interaction: ...; intensity:low|medium|high". Speech and interaction should carry most uniqueness.',
    '- When an active tracked NPC has no personalitySummary and durable first-contact evidence supports one, write a compact natural-language seed using the best matching internal pattern plus concrete traits, speech style, interaction style, and intensity.',
    '- Choose an internal pattern only when evidence clearly matches the glossary. If unclear, mixed, or not a stylized pattern, use grounded general traits instead. Never guess a flashy profile from mood, attraction, relationship score, fear/hostility score, injury, gear, or a one-turn reaction.',
    '- Personality evidence may come from FINAL_NARRATION, SEMANTIC_PERSONALITY_EVIDENCE, previous tracker history, or explicit card/lore/scenario/context evidence summarized in the prompt. If those sources give no durable temperament, output unchanged.',
    'PERSONALITY_ARCHETYPE_GLOSSARY:',
    PERSONALITY_ARCHETYPE_GLOSSARY,
    '- If personalitySummary already exists, use unchanged unless FINAL_NARRATION or explicit first-contact seed gives durable, non-temporary refinement. Do not rewrite it from current mood, attraction, relationship state, fear/hostility level, wounds, status, gear, temporary reactions, or this-turn events.',
    '- NPC revealedName is identity tracking only. If the final narration explicitly reveals that an already tracked generic NPC/person/role is actually named something, set NPC to the existing tracker label and revealedName to the revealed proper name. Example: tracked NPC "bystander" says "Torvinash." as an introduction -> NPC=bystander and revealedName=Torvinash.',
    '- Use revealedName only when the narration semantically identifies which tracked generic NPC received the name. If there are multiple possible generic NPCs and identity is unclear, use (none).',
    '- Add wounds/status only when the prose establishes an actual ongoing injury, ailment, restraint, impairment, or continuing condition. This includes any body part, organ, sense, mental function, magic/poison/disease effect, or status that would continue to affect later action.',
    '- A hit, blow, impact, fall, shove, knockdown, stagger, flinch, gasp, pain spike, breath loss, being winded, or "the wind is knocked out" is not a tracked wound/status by itself.',
    '- Track rib/chest/torso effects only if the narration explicitly establishes a lasting injury or continuing status such as bruised ribs, cracked rib, broken rib, bleeding, ongoing breathing trouble, or unconsciousness.',
    '- Impact/result strength is a severity ceiling, not tracker evidence. A strong hit may allow a worse injury only if the final prose actually states that continuing injury.',
    '- If deterministic contextual injury caps are provided below, they mark mechanically resolved persistent injuries from NPC/companion attacks. Use FINAL_NARRATION to extract the concrete wound/status that was actually described for that capped target, but never exceed the listed severity/condition limit.',
    '- If a deterministic fatal outcome is provided below, the listed target is dead. The tracker delta must set that NPC condition to dead when the final narration renders the death.',
    '- For severity, map the prose semantically: minor surface harm/status -> bruised; clear injury, bleeding, poisoning, sickness, sprain, concussion, exhaustion, or moderate status -> wounded; fracture, broken/dislocated limb, deep wound, heavy bleeding, severe impairment, paralysis, unconsciousness, or life-threatening status -> badly_wounded or critical as appropriate; death only when explicit.',
    '- For NPCs, anchor injury/recovery to the named or tracked NPC the narration says was affected. If the resolved user action visibly injured its target, track that target. If an NPC action visibly injured another NPC, track that named/tracked NPC. Do not move an injury to the user unless the narration says the user/persona was affected.',
    '- Treat injuries/status/gear/inventory/tasks affecting the user/player/persona/active protagonist as TrackerUpdateEngine.User, even when the narration uses the persona name, "they", or body-part possessives instead of the literal word user.',
    '- USER INVENTORY/POSSESSION DELTA: update TrackerUpdateEngine.User.inventoryAdd and inventoryRemove from the semantic possession state established by FINAL_NARRATION, not from a fixed verb list.',
    '- Add inventoryAdd when FINAL_NARRATION explicitly establishes that an item has entered {{user}} possession, control, carried belongings, hands, pocket, pouch, bag, pack, belt, clothing, stowed equipment, or otherwise remains on their person. Verbs such as pick up, take, receive, pocket, tuck away, keep, accept, sling, holster, stow, equip, or carry are examples only; the real test is whether the final narration confirms {{user}} actually has the item after the narrated beat.',
    '- Remove inventoryRemove when FINAL_NARRATION explicitly establishes that an item leaves {{user}} possession/control or is no longer usable/available to them, including being dropped, left behind, handed away, given away, spent, consumed, lost, destroyed, discarded, seized, or broken beyond use.',
    '- Do not add inventory merely because an item is visible, nearby, mentioned, reachable, desired, attempted, requested, or offered. Add it only when FINAL_NARRATION confirms possession/control. Do not remove inventory merely because an item is drawn, held, inspected, used, shown, referenced, or briefly handled unless FINAL_NARRATION confirms it no longer remains with {{user}}.',
    '- Preserve the exact item phrase from FINAL_NARRATION when possible, and output only the changed item names. Do not duplicate existing inventory. Use User.gearAdd/gearRemove for visible worn/equipped gear changes when that is the more accurate tracker field.',
    '- CURRENT SCENE ITEM DELTA: SceneItemState is hidden, ephemeral object availability for the current place/area only. Use SceneItemState.add and SceneItemState.remove; never put these objects in user or NPC gear/inventory unless FINAL_NARRATION separately establishes possession.',
    '- Add SceneItemState.add when FINAL_NARRATION physically establishes a concrete inanimate object or material as present in the current scene, whether it is loose, placed, fixed, obstructed, locked, embedded, or otherwise difficult to manipulate. Exclude dialogue claims, hypotheticals, wishes, negated/absent items, latest-user-only assertions, body parts, natural weapons, and items currently carried or worn by an NPC. Scene presence does not imply reachability, successful access, ownership, or user possession.',
    '- Remove SceneItemState.remove when FINAL_NARRATION establishes that a saved current-scene item was taken, transferred, consumed, destroyed, removed, or otherwise ceased to be present. A completed pickup should remove the scene item and add the same item to the acquiring actor in one delta. A completed drop or leave-behind should remove it from the actor and add it to SceneItemState.',
    '- SceneItemState is not permanent location memory. Deterministic code owns the scene key and clears items on a place/area transition. Never output or invent a scene key or location ID.',
    '- USER CURRENCY DELTA: update TrackerUpdateEngine.User.currencyAdd and currencyRemove from completed money/currency changes in FINAL_NARRATION. A stored ECONOMY_CONTEXT.pendingPrice may also supply the amount for a payment that FINAL_NARRATION confirms but does not restate.',
    '- Add currencyAdd when FINAL_NARRATION explicitly establishes that {{user}} receives, earns, is paid, loots, finds, pockets, wins, or otherwise gains currency. Remove currencyRemove when FINAL_NARRATION explicitly establishes that {{user}} pays, spends, gives, loses, is robbed of, has seized, or otherwise loses currency.',
    '- Price quote only: when FINAL_NARRATION establishes a concrete cost, fee, wage, price, fare, bribe amount, contract pay, or other quoted amount but no completed payment/exchange happens yet, do not change currency. Instead set EconomyState.pendingPriceAmount, pendingPriceItem, pendingPricePayee, and pendingPriceEvidence for the most immediate actionable price.',
    '- Pending price payment: if ECONOMY_CONTEXT.pendingPrice exists and the latest user input plus FINAL_NARRATION semantically confirm that {{user}} delivers/authorizes the payment for that pending price, set EconomyState.payPendingPrice=Y, set TrackerUpdateEngine.User.currencyRemove to the pending amount if no more specific paid amount is stated, and set EconomyState.clearPendingPrice=Y. This is semantic payment confirmation, not keyword matching: do not mark it for asking about price, promising future payment, agreeing to a deal without payment delivery, attempted/refused payment, credit/debt, or ambiguous handling of coins.',
    '- Clear pending price without payment only when FINAL_NARRATION clearly abandons, refuses, replaces, completes through credit/debt instead of immediate payment, or leaves the transaction/scene behind. Then set EconomyState.clearPendingPrice=Y and do not remove currency.',
    '- Preserve the exact amount and currency phrase from FINAL_NARRATION or ECONOMY_CONTEXT.pendingPrice when possible, such as "50 sv", "$20", "12 cr", "3 spirit stones", or "two ration chits". Prefer the default/current tracker currency abbreviation when the narration uses the currency name, such as "5 sv" for "5 silver". Do not infer prices, wages, fees, rewards, loot value, balances, conversions, debt, or change unless the final narration or pendingPrice states the amount.',
    '- NPC POSSESSION DELTA: use NPC inventoryAdd/inventoryRemove and currencyAdd/currencyRemove for possessions explicitly revealed, gained, lost, transferred, spent, destroyed, or removed in FINAL_NARRATION.',
    '- Add NPC inventory only when FINAL_NARRATION establishes that a specific NPC owns/carries the item or that the item remains on, in, or with that NPC\'s dead body/remains after a loot search. Visible worn/equipped items remain NPC gear, not inventory.',
    '- Add NPC currency when FINAL_NARRATION reveals a concrete amount still carried by that NPC or remaining with their body/remains. Do not move revealed loot to {{user}} merely because it is visible, found, reachable, or searched.',
    '- When FINAL_NARRATION confirms a completed transfer from an NPC/body to {{user}}, remove the exact item/currency from that NPC and add it to {{user}} in the same delta. A transfer happens once; never duplicate ownership or regenerate removed loot.',
    '- Revealed keepsakes, tools, supplies, documents, containers, and other possessions belong in NPC inventory only when the narration clearly associates them with that NPC. Do not invent possessions in the tracker block.',
    '- Use the latest user input only to identify who the acting user/player/persona is and which described body/item/task belongs to them. Do not extract changes from the latest user input unless the same change also appears in the final assistant narration.',
    '- Remove wounds/status only when the prose explicitly says the injury/status is healed, cured, recovered, restored, regenerated, magically healed, knitted closed, gone, or no longer impairing. Bandaging, splinting, dressing, cleaning, stitching, stabilizing, normal care, or starting treatment does NOT remove injuries unless the prose also says the injury/status is gone, healed, cured, fully recovered, or no longer impairing.',
    '- Natural full recovery should be reflected only when FINAL_NARRATION clearly establishes a completed safe recovery transition: the danger/scene has resolved and time advances through safe lodging, overnight rest, travel downtime, or an explicit recovery time skip. Do not mark full recovery from merely starting to rest, making camp, sleeping in an unsafe area, resting in a dungeon/battlefield/pursuit, or ordinary treatment without completed safe downtime.',
    '- Never rewrite full tracker lists. Return deltas only.',
    '- LIST FORMAT: For every Add/Remove list field, output (none) or separate multiple complete entries with " | ". A comma is part of one entry and MUST NOT separate entries. Example: woundsAdd=deep cut, left forearm | bruised ribs.',
    '- Use condition=unchanged unless the narration explicitly changes overall condition.',
    '- NPC entries are only for named or currently tracked NPCs with explicit condition, wound, status, visible gear, revealed inventory/currency, possession transfer, stable personalitySummary changes, or stable background/knowledge/practicedSkills changes.',
    '- NPC background, knowledge, and practicedSkills are hidden grounding memory. Record only durable facts established by the character card, lore, scenario, explicit setup, or persistent visible evidence. Keep them concise. Do not infer specialized expertise from intelligence, occupation title, age, composure, or one successful current action. These fields guide narration only and never alter mechanics.',
    '- If TrackerUpdateEngine.NPC.count > 0, every NPC[index] entry must include NPC, revealedName, personalitySummary, background, knowledge, practicedSkills, condition, woundsAdd, woundsRemove, statusAdd, statusRemove, gearAdd, gearRemove, inventoryAdd, inventoryRemove, currencyAdd, and currencyRemove.',
    '- If uncertain, output (none).',
    '- Inside the fenced tracker block, output exactly the compact tracker lines. No prose. No JSON. No extra labels.',
    '',
    'USER_KNOWLEDGE_LEDGER:',
    '- Also output UserKnowledgeLedger lines. This hidden ledger tracks only persistent facts about {{user}}.',
    '- Use personalKnowledge for a specific NPC/group that directly saw, heard, experienced, was told, or can personally remember a concrete fact about {{user}}.',
    '- Use reputationKnowledge for spreadable reputation or achievement facts about {{user}}. Reputation may start private when the achievement happened but is not yet known; it becomes public only when witnessed, reported, proven, discovered, or visibly consequential.',
    '- Reputation valence is only good, bad, or fear. Do not create ridicule or mixed reputation. If different audiences would react differently, create separate scoped entries.',
    '- Create entries only for resolved, persistent, socially meaningful facts. Do not store ordinary conversation, temporary mood, trivial actions, private facts with no future relevance, or comedy/flavor unless it materially affects future NPC behavior.',
    '- Knowledge must be access-limited. NPCs/groups know only what they plausibly had access to; public reputation spreads only through scope, witnesses, institutions, reports, proof, visible aftermath, or ordinary rumor channels.',
    '- Good reputation: rescue, mercy, honored promises, respected achievements, protecting people, defeating public threats, or helping a respected group.',
    '- Bad reputation: crimes, betrayal, exposed lies, coercion, harm to innocents, theft, cruelty, dishonor, or helping an audience enemy.',
    '- Fear reputation: dangerous power, killing feared threats, brutal public dominance, surviving impossible danger, or deeds that make strangers cautious rather than admiring.',
    '- If no relevant knowledge or reputation is created, output both counts as 0.',
    '',
    'FAME_INFAMY_LEDGER:',
    '- Also output FameInfamyLedger lines. This hidden ledger tracks simple public/local standing points for {{user}}.',
    '- Create at most one fame event and at most one infamy event per final narration. fameDelta and infamyDelta are each only 0 or 1.',
    '- Only award points for resolved, visible, socially meaningful events with a plausible public/community knowledge path: witnesses, officials, guilds, victims, rescued people, patrons, reports, public aftermath, proof, or ordinary rumor channels.',
    '- Fame examples: rescuing/protecting people, completing a visible public quest, defeating a public threat, showing public mercy, honoring a meaningful promise, helping a respected group, or creating clearly beneficial public order.',
    '- Infamy examples: crimes, betrayal, harm to innocents, public cruelty/coercion, destructive violence, attacking respected figures, helping a known enemy, terrifying public displays, or visibly dangerous conduct that a community would condemn or fear.',
    '- Do not award fame/infamy for ordinary conversation, private unknowable acts, harmless weirdness, being nonhuman alone, failed attempts, flavor, routine shopping, flirting, or self-defense unless it is excessive, public, or socially consequential.',
    '- location must be the current settlement/community/route/region where the social reputation would be remembered, such as a town, village, district, guild, road, camp, or region. If no clear place/community exists, use (none) and deltas 0.',
    '- reason is a concise stable summary of why the public standing changed. evidence is the exact visible/public fact from FINAL_NARRATION that supports it.',
    '',
    'WORLD_STATE_DELTA:',
    '- Also output WorldStateDelta lines. This hidden state tracks broad scene continuity: current settlement/community, specific place, area, indoor/outdoor state, broad time of day, and deterministic weather.',
    '- MECHANICAL_TRACKER_AFTER.worldState already includes the current semantic WorldTransition. Do not repeat a location, indoor/outdoor, or time transition already represented there. WorldStateDelta contains only additional state explicitly established by FINAL_NARRATION and not already present in MECHANICAL_TRACKER_AFTER.worldState.',
    '- Update location only from explicit FINAL_NARRATION facts. reputationLocation is the settlement/community/route/region used for fame/infamy lookup. place is the specific location/building/site. area is the room, street section, counter, field, campsite, road segment, or local sub-area.',
    '- Use unchanged for any field not explicitly changed or clarified. Use (none) only when the narration explicitly leaves the prior place/community behind and no replacement is knowable.',
    '- timeAdvance is none unless FINAL_NARRATION completes a meaningful transition: travel, waiting, sleep/rest, a completed long activity, later that day, overnight rest, or explicit time skip. Use slot for movement across broad time periods, overnight for completed overnight stays, day for a full-day or longer skip, and explicit only when timeOfDay is directly stated without implying elapsed time.',
    '- timeAdvanceCount is the exact number of timeAdvance units completed in FINAL_NARRATION. Use 1 for none, explicit, and ordinary single transitions. For example, three days passing is timeAdvance=day and timeAdvanceCount=3; two broad time periods passing is timeAdvance=slot and timeAdvanceCount=2.',
    '- Use timeAdvance=explicit with timeAdvanceMinutes when FINAL_NARRATION covers a specific span that is not a whole slot: "two hours pass" is 120, "they ride for half the day" is 360. Leave timeAdvanceMinutes=0 for every other value.',
    '- timeOfDay must be unchanged, morning, afternoon, evening, or night. Use it only when explicitly stated or implied by a completed transition such as dawn, noon, dusk, nightfall, or morning after rest.',
    '- In ordinary turns, weatherCondition must be unchanged; do not choose weather. A separate ADVENTURE INTRO instruction may allow copying an explicitly narrated opening condition. Weather progression remains deterministic code-owned. Set weatherTick=tick only when a completed time/location transition should allow the stored weather pattern to advance; otherwise use auto or none.',
    '',
    'BOUND_COMPANION_STATE:',
    '- Also output BoundCompanionState lines. This hidden state tracks only explicitly established inner companions, possession/shared-vessel entities, intelligent weapons/items, bound spirits/artifacts, or implants that can communicate with {{user}}.',
    '- Set status=active only when FINAL_NARRATION or already-established context explicitly confirms the bond/possession/shared vessel/intelligent item is active, accepted, completed, awakened, or already part of {{user}} and able to communicate internally or through the item.',
    '- Set status=inactive only when an established companion is explicitly severed, removed, dismissed, destroyed, permanently silenced, or no longer connected.',
    '- Set status=unchanged for pending offers, invitations, bargaining, incomplete rituals, "do you accept?" moments, unaccepted possession proposals, unclear voices, dreams, hallucination ambiguity, metaphors, rumors, or no explicit change.',
    '- Do not invent a companion. If active, name/type/vessel/voice/evidence must come from explicit narration or established context. Use (none) for unknown optional fields. Evidence is the concrete text fact that establishes the active/inactive change.',
    '',
    'PENDING_BOUNDARY_STATE:',
    '- Also output PendingBoundaryState lines. This hidden state tracks an explicit NPC boundary that may matter on the next turn.',
    '- Set status=set only when FINAL_NARRATION clearly shows a specific NPC setting or renewing a boundary toward {{user}}: telling/asking {{user}} to stop, let go, release, back off, return an item, leave a space, not block departure, not touch/kiss/escalate intimacy, or visibly trying to pull away/leave/keep an item from {{user}}.',
    '- Set status=clear when the current pending boundary is resolved or no longer applicable: {{user}} releases, returns, backs off, stops the behavior, the NPC accepts/withdraws the boundary, the scene moves away, the target is gone, or the narration makes the boundary moot.',
    '- Set status=unchanged when FINAL_NARRATION neither establishes/renews nor resolves a boundary. Do not set a boundary merely because mechanics expected one; the NPC must actually show it in the final narration.',
    '- boundaryId is code-owned. For renewal or clear, copy the exact active boundaryId from PREVIOUS_STATE. For a genuinely new boundary, use (none); code assigns its ID. Never invent, alter, or reuse an ID from another boundary.',
    '- Type must be restraint, object_access, space_access, departure, intimacy, or none. TargetNPC is the NPC who set the boundary. ObjectOrAccess is the restrained behavior, item, doorway, route, space, departure, or intimate advance being refused.',
    '- Evidence must cite the visible spoken or behavioral boundary in FINAL_NARRATION. This is hidden bookkeeping only; never add visible tracker text for it.',
    '',
    'LATENT_FAVOR_PRESENTATION:',
    '- MECHANICAL_TRACKER_AUTHORITY.powerActorFavor is the only favor opportunity eligible for confirmation. If it is absent, output (none) for both lines.',
    '- Copy its exact FavorId only when FINAL_NARRATION visibly presents that authorized favorable approach through the named actor, an ordinary representative, or a message, and visibly connects the approach to the established help. If narration omits or merely foreshadows it, output (none).',
    '- Evidence must be an exact concise quotation from FINAL_NARRATION proving the approach appeared. Never confirm from the handoff alone.',
].join('\n');

export const TRACKER_DELTA_TEMPLATE = `${TRACKER_DELTA_FENCE}
${TRACKER_DELTA_START}
TrackerUpdateEngine.User.condition=unchanged
TrackerUpdateEngine.User.woundsAdd=(none)
TrackerUpdateEngine.User.woundsRemove=(none)
TrackerUpdateEngine.User.statusAdd=(none)
TrackerUpdateEngine.User.statusRemove=(none)
TrackerUpdateEngine.User.gearAdd=(none)
TrackerUpdateEngine.User.gearRemove=(none)
TrackerUpdateEngine.User.inventoryAdd=(none)
TrackerUpdateEngine.User.inventoryRemove=(none)
SceneItemState.add=(none)
SceneItemState.remove=(none)
TrackerUpdateEngine.User.currencyAdd=(none)
TrackerUpdateEngine.User.currencyRemove=(none)
EconomyState.payPendingPrice=N
EconomyState.pendingPriceAmount=(none)
EconomyState.pendingPriceItem=(none)
EconomyState.pendingPricePayee=(none)
EconomyState.pendingPriceEvidence=(none)
EconomyState.clearPendingPrice=N
TrackerUpdateEngine.User.tasksAdd=(none)
TrackerUpdateEngine.User.tasksRemove=(none)
TrackerUpdateEngine.User.commitmentsAdd=(none)
TrackerUpdateEngine.User.commitmentsRemove=(none)
TrackerUpdateEngine.NPC.count=0
TrackerUpdateEngine.NPC[0].NPC=(none)
TrackerUpdateEngine.NPC[0].revealedName=(none)
TrackerUpdateEngine.NPC[0].personalitySummary=unchanged
TrackerUpdateEngine.NPC[0].appearance=unchanged
TrackerUpdateEngine.NPC[0].attire=unchanged
TrackerUpdateEngine.NPC[0].pronouns=unchanged
TrackerUpdateEngine.NPC[0].background=unchanged
TrackerUpdateEngine.NPC[0].knowledge=unchanged
TrackerUpdateEngine.NPC[0].practicedSkills=unchanged
TrackerUpdateEngine.NPC[0].condition=unchanged
TrackerUpdateEngine.NPC[0].woundsAdd=(none)
TrackerUpdateEngine.NPC[0].woundsRemove=(none)
TrackerUpdateEngine.NPC[0].statusAdd=(none)
TrackerUpdateEngine.NPC[0].statusRemove=(none)
TrackerUpdateEngine.NPC[0].gearAdd=(none)
TrackerUpdateEngine.NPC[0].gearRemove=(none)
TrackerUpdateEngine.NPC[0].inventoryAdd=(none)
TrackerUpdateEngine.NPC[0].inventoryRemove=(none)
TrackerUpdateEngine.NPC[0].currencyAdd=(none)
TrackerUpdateEngine.NPC[0].currencyRemove=(none)
UserKnowledgeLedger.personal.count=0
UserKnowledgeLedger.personal[0].knownBy=(none)
UserKnowledgeLedger.personal[0].scope=private
UserKnowledgeLedger.personal[0].topic=(none)
UserKnowledgeLedger.personal[0].truth=true
UserKnowledgeLedger.personal[0].confidence=certain
UserKnowledgeLedger.personal[0].line=(none)
UserKnowledgeLedger.personal[0].reason=(none)
UserKnowledgeLedger.reputation.count=0
UserKnowledgeLedger.reputation[0].scope=private
UserKnowledgeLedger.reputation[0].valence=good
UserKnowledgeLedger.reputation[0].topic=(none)
UserKnowledgeLedger.reputation[0].truth=true
UserKnowledgeLedger.reputation[0].confidence=certain
UserKnowledgeLedger.reputation[0].line=(none)
UserKnowledgeLedger.reputation[0].origin=(none)
UserKnowledgeLedger.reputation[0].reason=(none)
FameInfamyLedger.count=0
FameInfamyLedger[0].location=(none)
FameInfamyLedger[0].fameDelta=0
FameInfamyLedger[0].infamyDelta=0
FameInfamyLedger[0].reason=(none)
FameInfamyLedger[0].evidence=(none)
WorldStateDelta.reputationLocation=unchanged
WorldStateDelta.place=unchanged
WorldStateDelta.area=unchanged
WorldStateDelta.indoors=unchanged
WorldStateDelta.timeAdvance=none
WorldStateDelta.timeAdvanceCount=1
WorldStateDelta.timeAdvanceMinutes=0
WorldStateDelta.timeOfDay=unchanged
WorldStateDelta.weatherCondition=unchanged
WorldStateDelta.weatherTick=auto
BoundCompanionState.status=unchanged
BoundCompanionState.name=(none)
BoundCompanionState.type=none
BoundCompanionState.vessel=(none)
BoundCompanionState.voice=(none)
BoundCompanionState.evidence=(none)
PendingBoundaryState.status=unchanged
PendingBoundaryState.boundaryId=(none)
PendingBoundaryState.targetNPC=(none)
PendingBoundaryState.type=none
PendingBoundaryState.objectOrAccess=(none)
PendingBoundaryState.evidence=(none)
LatentFavorPresentation.favorId=(none)
LatentFavorPresentation.evidence=(none)
${TRACKER_DELTA_END}
${TRACKER_DELTA_FENCE_END}`;
