"""python tools/art/paint_items.py [<id,id> | all] <seed> ...: one painting for each item, set piece and relic. They land in styles/items.

Runs with styles/.venv (Z-Image-Turbo, Apache 2.0). `picks.json` says which seed goes in the game when it isn't the first, and `cut.py items` puts it there."""
import os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
WORK = pathlib.Path(os.environ.get('GODWAKE_BODIES', pathlib.Path(__file__).resolve().parents[4] / 'godwake-rework-2026-12/styles')) / 'items'; WORK.mkdir(parents=True, exist_ok=True)
REAL = "Realistic grim dark fantasy, detailed matte painting for a modern isometric role playing game, worn believable materials, muted natural colors with one warm accent."
ALONE = "One single object, centered, seen whole, isolated on a plain flat medium gray background, soft light from the upper left. No text, no letters, no frame, no people, no hands, no body."
SUIT = "displayed empty and alone as if on an invisible stand, seen from the front"
SEWN = "sewn by hand with thick thread, tied with rawhide cords, from the fourteenth century"
THINGS = {
 # Weapons
 "the-patient-man": "A huge two handed great axe with one broad dark steel crescent blade, a long straight ash haft wrapped in old leather, a tiny calm bearded face carved in the iron above the blade, shown diagonally",
 "old-grudge": "A one handed arming sword, its steel blade full of dozens of small tally marks scratched in rows, a plain iron crossguard, a grip of dark red leather, shown diagonally",
 "last-coin": "A short sword with a narrow bright blade and an old worn gold coin set in the middle of its crossguard, a frayed black grip, shown diagonally",
 "first-impression": "An elegant slim silver dagger with a polished mirror blade, a black handle and a small violet gem, shown diagonally",
 "quiet-word": "A dark thief's dagger with a blackened steel blade and a strip of soft gray cloth tied around its handle, shown diagonally",
 "two-birds": "A tall strung longbow of brown yew, its two tips carved as small bird heads, a grip of dark green leather, no arrows, shown diagonally",
 "third-time": "A tall strung longbow of dark wood, thick limbs with three wide brass rings on them, three red feathers tied under the grip, no arrows, shown diagonally",
 "long-goodbye": "A very long pale white ash longbow with curved bone tips, a taut string and a faded blue ribbon tied to it, shown diagonally",
 "spent-candle": "A wizard's wooden staff with a thick half melted white candle on its top, one small flame, wax running down the wood, shown diagonally",
 "cinderwick": "A wizard's staff of black charred wood whose top splits in two: one half glowing with embers, the other half covered in blue ice, shown diagonally",
 "crowd-pleaser": "A wizard's gnarled wooden staff that ends in a wide fan of five short branches, a small orange flame burning on the tip of every branch, shown diagonally",
 "loud-knuckles": "A pair of fighter's hand wraps of dirty white cloth with small bronze studs over the knuckles, rolled as if around fists, lying side by side",
 "open-door": "A pair of hand wraps of dark green cloth with a round bronze plate on the back of each, lying side by side, one cloth end loose",
 "borrowed-breath": "A pair of hand wraps of orange and black striped cloth, faintly steaming, lying side by side",
 "bears-share": "A pair of leather gloves with five long curved real bear claws on each, brown fur at the wrists, lying side by side",
 "encore": "A medieval lute of dark red wood with a round carved sound hole, worn varnish, silver strings and a long neck, shown diagonally",
 # Off hand
 "low-door": "A wide low rectangular wooden shield that looks like a heavy cellar door, dark oak planks, iron hinges and an iron ring handle in the middle, seen from the front",
 "second-opinion": "A short left hand parrying dagger with a wide basket guard of steel and a broad short blade, shown diagonally",
 "crows-foot": "A dried black crow's foot with sharp claws hanging from a loop of red string, a charm",
 "hollow-quiver": "A long cylindrical leather quiver full of arrows with gray feathers, its front worn through with round holes, a strap, shown diagonally",
 "small-bell": "A small old bronze hand bell with a dark wooden handle and a crack on its side",
 "ember-jar": "A round potbellied medieval clay jar with holes cut in its sides, full of glowing red embers, a wooden stopper and a loop of rope",
 "index-of-small-mistakes": "A thick old closed book with a worn brown leather cover, a brass clasp and dozens of small paper bookmarks sticking out of its pages, seen from the front and slightly above",
 # Head
 "the-tally": "A butcher's iron skullcap helmet with rows of scratched tally marks on its brow and a leather chin strap",
 "crown-of-bad-ideas": "A crooked homemade iron crown with one point bent and another one missing, a playing die set in its front as a jewel",
 "blindfold": "A long strip of black silk cloth tied in a knot, folded as a blindfold, with one embroidered closed eye in gold thread",
 "plague-mask": "A plague doctor's mask of dark leather with a long beak, round glass eyes and brass rivets",
 "jacks-cap": "A jester's cap of patched red and black cloth with three drooping points and a little brass bell on each",
 "duelists-mask": "A half mask that only covers the eyes and the nose, like at a masked ball, made of thin polished steel with fine engraved swirls, two almond eye holes and a long black ribbon on each side",
 "drunkards-hat": "A battered brown felt hat with a wide brim, a cork and a small glass flask tucked in its band, wine stains",
 # Body
 "briar-coat": f"A medieval hide jerkin wrapped all around with living thorny briar branches, long thorns on the shoulders, a rope belt, {SEWN}, {SUIT}",
 "slow-debt": f"A thick padded gambeson of quilted brown cloth with three rows of iron buckles across the chest, {SUIT}",
 "fencers-coat": f"A white quilted linen fencing doublet of the sixteenth century, laced at the front, short skirt, a few thin sword cuts sewn up with red thread, {SEWN}, {SUIT}",
 "red-ledger": f"A dark red wool robe of a medieval moneylender, rows of tiny ink writing sewn all over its front like the pages of an account book, a broad belt with a small iron lock, {SEWN}, {SUIT}",
 "scar-coat": f"A leather cuirass full of old cuts stitched up again with thick pale thread like scars, {SUIT}",
 "fools-motley": f"A jester's coat of worn diamonds of green, purple and ochre cloth with brass buttons, {SUIT}",
 # Boots
 "dead-mans-boots": f"A pair of tall black medieval boots of soft cracked leather, wrapped to the knee with strips of gray grave cloth, earth and a bit of moss on them, {SEWN}, standing side by side",
 "early-bird": f"A pair of low medieval ankle boots of pale tan suede, folded over at the top, a small gray feather wing sewn on the outer side of each, {SEWN}, standing side by side",
 "waiting-shoes": "A pair of soft dark gray felt shoes with cobwebs between them, standing side by side",
 "wandering-soles": f"A pair of soft medieval wanderer's boots made of patches of leather in different browns, wound around the calf with long cords, road dust on them, {SEWN}, standing side by side",
 "dancing-shoes": f"A pair of pointed medieval court shoes of bright red leather with long curled toes and a tiny silver bell on each, {SEWN}, standing side by side",
 "road-worn": f"A pair of very worn old medieval boots of gray brown leather, holes at the toes, ragged tops, mended with coarse string, one sole coming off, {SEWN}, standing side by side",
 # Sets
 "warlords-panoply-head": "A warlord's closed steel helm with a tall crest of red horsehair and gold trim",
 "warlords-panoply-body": f"The steel breastplate and wide shoulder plates of a medieval warlord with a dark red sash and worn gold edges, only the chest armor, no helmet, no legs, no arms, {SUIT}",
 "warlords-panoply-boots": "A pair of steel sabaton armored boots with gold trim and red leather, standing side by side",
 "bloodrage-wrath-head": "A barbarian's horned iron helmet with fur and a streak of dried red war paint",
 "bloodrage-wrath-body": f"A barbarian's harness of wide leather straps and a thick wolf pelt with red painted bones, {SUIT}",
 "bloodrage-wrath-boots": "A pair of barbarian boots of heavy fur bound with red leather straps, standing side by side",
 "nightveil-garb-head": "A deep black cloth hood with a half mask and dark violet lining",
 "nightveil-garb-body": f"A medieval thief's armor of dark layered leather scales with a short black hooded mantle lined in violet, crossed belts with small knives, {SEWN}, {SUIT}",
 "nightveil-garb-boots": f"A pair of soft black medieval thief's boots of thin leather, wound with long violet cloth strips from the ankle to the knee, {SEWN}, standing side by side",
 "oathbound-regalia-head": "A paladin's white enamelled steel helm with a gold sunburst on its brow",
 "oathbound-regalia-body": f"The white enamelled breastplate and shoulder plates of a holy paladin with a golden sun on the chest and a blue cloth under it, only the chest armor, no helmet, no legs, no arms, {SUIT}",
 "oathbound-regalia-boots": "A pair of white enamelled armored boots with gold trim, standing side by side",
 "wolfpack-kit-head": "An empty hunter's hood sewn from a gray wolf pelt, with the two wolf ears on top and a dark hollow opening where the face goes, nobody in it",
 "wolfpack-kit-body": f"A medieval hunter's jerkin of green leather with a gray wolf fur mantle on the shoulders, bone toggles and a belt with a small horn, {SEWN}, {SUIT}",
 "wolfpack-kit-boots": "A pair of hunter's boots of gray wolf fur and brown leather, standing side by side",
 "cloudstep-regalia-head": "A monk's headband of pale blue cloth with a white cloud embroidered on it, its two ends floating",
 "cloudstep-regalia-body": f"A monk's robe of pale blue and white cloth with a wide sash and embroidered clouds, {SUIT}",
 "cloudstep-regalia-boots": "A pair of old woven rice straw sandals with long pale blue cloth ties, lying side by side, seen from above at an angle",
 "arcanists-study-head": "A wizard's deep blue hood with silver stars and runes embroidered on its edge",
 "arcanists-study-body": f"A wizard's long deep blue robe with silver runes on its edges and a belt with small scroll cases, {SUIT}",
 "arcanists-study-boots": "A pair of deep blue velvet slippers with curled toes and silver embroidery, standing side by side",
 "greenmantle-vestments-head": "A druid's hood of moss and green leaves with two small deer antlers",
 "greenmantle-vestments-body": f"A druid's hide robe covered with living leaves, moss and bark plates on the shoulders, {SUIT}",
 "greenmantle-vestments-boots": "A pair of druid's boots of bark and green hide with small mushrooms growing on them, standing side by side",
 "troubadours-motley-head": "A troubadour's wide velvet hat of wine red with a long white feather and a gold pin",
 "troubadours-motley-body": f"A troubadour's wine red velvet doublet with gold embroidery and slashed puffed sleeves, {SUIT}",
 "troubadours-motley-boots": "A pair of troubadour's pointed wine red shoes with gold buckles, standing side by side",
 # Relics
 "heartwood-talisman": "A talisman made of a knot of living wood with a small green leaf growing from it, on a leather cord",
 "bulwark-sigil": "An old round iron shield boss with a glowing pale blue ward hammered into it",
 "ironheart-brooch": "A heavy dwarven iron brooch shaped like an anatomical heart with a dent in its middle and a pin",
 "band-of-renewal": "A plain smooth ring carved from pale green jade",
 "wardstone-of-the-unbroken": "A square gray keystone with a carved tower on it, cracked but held together with gold in its cracks",
 "ring-of-the-restless-lich": "A black gold ring still on a dry skeletal finger bone, with a sickly green gem",
 "sages-diadem": "A thin silver diadem with one blue sapphire in the middle that glows faintly",
 "hunters-eye": "A hawk's amber eye turned to stone, set in a bronze amulet",
 "gauntlets-of-the-titan": "A pair of enormous thick bronze gauntlets with worn plates, lying side by side",
 "reavers-chain": "A coiled heavy iron chain with barbed hooks on its links, rust and dried blood",
 "duelists-whetstone": "A long gray whetstone worn in the middle, in an open leather case with brass corners",
 "mask-of-the-perfect-kill": "A blank white porcelain face mask with one small chip under the left eye",
 "idol-of-the-threefold-hunt": "A small dark wooden idol whose single body has three heads: a wolf, a hawk and a snake",
 "hammer-of-the-deep-forge": "A short massive dwarven smith's hammer with glowing orange runes on its black steel head, shown diagonally",
 "cloak-of-the-nightwind": "A folded cloak of black wool with a silver crescent clasp, its edge blowing in the wind",
 "codex-of-the-veiled-star": "A closed dark blue book with a silver star half hidden behind an engraved veil on its cover, seen from the front and slightly above",
 "the-last-oath": "A broken shard of a paladin's bright sword blade tied with a strip of white cloth and a red wax seal",
 "serpent-fang-ring": "A silver ring shaped like a coiled viper biting, one long fang with a green drop of venom on its point",
}
if __name__ == '__main__':
    who = list(THINGS) if sys.argv[1] == 'all' else sys.argv[1].split(','); seeds = [int(s) for s in sys.argv[2:]] or [1]
    jobs = [(f"{THINGS[w]}. {ALONE} {REAL}", 704, 704, s, WORK / f"{w}-{s}.png") for s in seeds for w in who]
    from zimage import paint
    paint([j for j in jobs if not j[4].exists()])
