import { COLOR, mix, type RGB } from './palette';
import { fillRect, type TrixelSprite } from './rasterizer';
import { REN_PORTRAIT } from './renPortrait';

/**
 * Comms portraits on a common 96-pixel canvas. Most plates use 3-pixel
 * cells; a finer plate can opt in to drawing single pixels.
 * The sheets are in screen space: no world-facing transform is appropriate.
 */
export const PORTRAIT_IDS = [
    'ren', 'pilot', 'port', 'skipper', 'dispatcher', 'steward',
    'mechanic', 'operator', 'clerk', 'archive', 'sales', 'ren-recording', 'unknown',
] as const;
export type PortraitId = (typeof PORTRAIT_IDS)[number];

const PORTRAIT_SIZE = 96;

// k/d/n/i: ink through ivory; g/r/b: signal paints. Each face has its own
// three-value skin ramp (u/s/f), and each uniform its own cloth ramp (a/A/L).
const { ink, metal, cream, gold, hull, glass } = COLOR;
type Ramp = readonly [RGB, RGB, RGB];
const paint = { k: ink, d: metal, n: mix(metal, cream, 0.37), i: cream, g: gold, r: hull, b: glass };
const ochre = mix(hull, gold, 0.61);
const copper = mix(metal, ochre, 0.61);
const umber = mix(metal, ochre, 0.32);
const sand = mix(ochre, cream, 0.54);
const skin = {
    bronze: [umber, copper, mix(copper, sand, 0.50)],
    warm: [copper, ochre, sand],
    pale: [mix(metal, hull, 0.42), mix(hull, sand, 0.69), mix(sand, cream, 0.49)],
} as const;
const cloth = {
    red: [mix(metal, hull, 0.54), hull, mix(hull, cream, 0.34)],
    blue: [mix(metal, glass, 0.38), mix(metal, glass, 0.72), mix(glass, cream, 0.34)],
    ochre: [copper, mix(ochre, gold, 0.59), mix(gold, cream, 0.45)],
    ivory: [mix(metal, cream, 0.33), mix(metal, cream, 0.68), cream],
} as const;

type PortraitPlate = { cellSize: number; colors: Record<string, RGB>; rows: string[] };

function plate(face: Ramp, coat: Ramp, drawing: string): PortraitPlate {
    return {
        cellSize: 3,
        colors: { ...paint, u: face[0], s: face[1], f: face[2], a: coat[0], A: coat[1], L: coat[2] },
        rows: drawing.trim().split('\n').map((row) => row.trim()),
    };
}

const plates = {
    ren: REN_PORTRAIT,

    // Search-and-rescue pressure shell, cross, mirrored visor and chin seal.
    pilot: plate(skin.warm, cloth.ivory, `
        ............kkkkkkkk
        .........kkkLLLrrLLLkkk
        ........kLLLLLLrrLLLLAAk
        .......kLLLLLLrrrrLLLAAAk
        ......kLLLLLLrrLLrrLLAAAAk
        ......kLLLLLLrLLLLrLAAAAAk
        .....kLLLAAAArrLLrrAAAAAAak
        .....kLAAAdddrrrrrrdddAAAak
        ....kAAaddkkkkkkkkkkkkkdaAak
        ....kAadkLLLLibbbbbbbdddkAak
        ....kLdkbiiibbbbbbddddddkdAk
        ...kAAkbiibbbbbbdddddddddkaAk
        ...kLakbibbbbbddddddbbdddkAAk
        ...kLakbbbbbdddddddbbddddkaAk
        ...kAakbbbddddddddbbdddddkadk
        ...kAadkbdddddddddddddddkAadk
        ....kAAdkkddddddddddddkkAadk
        .....kAAAddkkkkkkkkkkddAAdk
        .....kaALLAAadddddddaAAAadk
        ......kaAAAAddAAAAAddAAAdk
        .......kaAAddkdkdkdkdAAdk
        ........kkAddkdkdkdkdAkk
        ........kdkkAAAAAAAAkkdk
        ......kkdrrdkkkkkkkkdrrdkk
        ....kkLAdrrrdAAAAAAdrrrdALkk
        ...kLLAAdrrrddAAAAddrrrdAALLk
        ..kLLAAAdrrrdkddddkdrrrdAAALLk
        .kLLAAAAdLLLdkAAAAkdLLLdAAAALAk
        kLLAAAAadAAAdkAAAAkdAAAdAAAAAAAk
        kAAAAAaadrrrdkkkkkkdrrrdAAAaaAAk
        kAAAAaaadrrrdAAAAAAdrrrdAAaaaAAk
        kaAAaaaadrrrdAaaaaAdrrrdAaaaaAak`),

    // Port control: service cap with an anchor-like brass device, square
    // jaw, neat moustache, epaulettes and a high double-breasted collar.
    port: plate(skin.bronze, cloth.blue, `
        .............kkkkkkkk
        ..........kkkLLAAALLAkkk
        ........kkLAAAAAgAAAAAAAk
        .......kLAAAAAAgigAAAAAAAk
        ......kLAAAAAAAgggAAAAAAAk
        ......kaaaaaaaagggaaaaaaak
        ......kggggggggggggggggggk
        ......kkddddddddddddddddkk
        .......kkkddddddddddddkkkk
        .......kdskkkkkkkkkksssdk
        .......kdfffffffssffffsdk
        ......usskkuufffssuukksdsu
        ......usssfikksffssikksfsu
        ......ussfffffsffssffffssu
        .......usfffffsffssfffsu
        .......usffffssfsusfffsu
        .......usfffsssuusssffsu
        .......usffukkkuuukkufsu
        ........usskkkffsskkksu
        ........usffffuususffsu
        ........kussfffffffssuk
        .......kakuuusssssuuuAak
        .......kAgkkuuussukkggAk
        .....kkaAAggkdkkdkggAAaakk
        ...kkLggAAdddkAAdddAAAgLLLkk
        ..kLggAAAAdddkAAdddAAAgggLLAk
        .kLAAAAAAAdddkAAAddAAAAAAAALAk
        kLAAAAAAAddddkgAAAddAAgggAAAAAk
        kAAAAAAAdddddkAAAAAddAirrAAAAAk
        kAAAAAaAdddddkAAAAAAddAAAAAaAAk
        kAAAaaaAdddddkgAAAAAAddAAAaaAAk
        kaAaaaaAdddddkAAAAAAAAddAaaaaak`),

    // The tug skipper: knitted watch cap, white forked beard, oilskins.
    skipper: plate(skin.pale, cloth.ochre, `
        ............kkkkkk
        ..........kkrrrrrrkkk
        ........kkrurrrrrrurrkk
        .......krrurrrurrrrurrrk
        ......krrurrrurrrrurrrruk
        ......krrrrrrrrrrrrrrrruk
        .....kurururururururururuk
        .....kurururururururururuk
        .....kuuuuuuuuuuuuuuuuuuuk
        ......knnfffsssssffffsnnk
        ......kinnnnffffssnnnnnik
        ......snisukkffsfsukkfsns
        .....usnsffssfffssffsssss
        .....ussfffffffssssffffsu
        ......usnffffsfffssffsnnu
        ......unnsfffsuuuusfsninu
        ......kinnssnnniinnnnnink
        ......kinnniiiinuuiiinnnk
        .......knniiisuusuuiiinnk
        .......knnniiissssiiinnk
        ........knniiiiniiiinnk
        ........knnnniiniinnnnk
        .......kAknnnninnnnnkAAk
        ......kLAAnknnnnnnknAAALk
        ....kkLLAAdnkknnknAAAAALLkk
        ..kkLLLAAAAdnkkkdAAAaAAALLLkk
        .kLLLAAAAAAAddkdAAAaaAAAAALLAk
        .kLAAAAAaAAAAddAAAaaaAAAAAAALk
        kLAAAAaaaAAAAAdAAaaaAAAAgAAAAAk
        kAAAAaaaaAAAAAdAaaaAAAAAgAAAAAk
        kAAAaaaaAAAAAadaaaAAAAAAgAAaaAk
        kaAaaaaaAAAAAadaaAAAAAAAgAaaaak`),

    // Night dispatcher: cropped silver hair and a chunky amber headset
    // with an articulated boom that crosses the dark side of the cheek.
    dispatcher: plate(skin.pale, cloth.blue, `
        ............kkkkkkk
        .........kkkgggggggkk
        ........kgggdddddddggkk
        .......kgdkkiiiiiikkdggk
        ......kgdkinnnnniiiikdgk
        ......kgkinnniiiiiinnkgdk
        .....kgdknniiiiinninnkgdk
        .....kgdknniiinnsnnsnkddk
        .....kgdknninnsffnssskdgk
        .....kgdknnnsfffsffsskdgk
        ....kgggknssfssfsuuuskgdgk
        ....kgigkssukksffsikksgigk
        ....kgggkssfiksffssiksdggk
        ....kdggdsffffsffssffudggk
        .....kdddusfffsffsffusddk
        ......kkkusfffssuusssdk
        .........usffffffsssdk
        .........kusffsuuukkdk
        ..........kusffsddggk
        ..........kussffssuk
        ..........kuuusssuk
        .........kAussuusuAk
        ........kLAAdssssdALk
        ......kkLAAAddssdAALAk
        ....kkLLAAAAddddAAaaALkk
        ...kLLAAAAAAAddAAaaaAALLkk
        ..kLAAAAAAAAAdAAaaaAAAALLAk
        .kLAAAAAAAAAAdAaaaAAAAAAALAk
        .kAAaaAAAAAAAdAaaAAddddAAALk
        kAAaaaAAAAAAAdAaAAAggiAAAaAAk
        kAaaaaAAAAAAAdAAAAAdddAAAaaAk
        kaaaaaAAAAAAAdAAAAAAAAAAaaaak`),

    // Linnet steward: high puff, wide tied red band, ivory crossover tunic.
    steward: plate(skin.bronze, cloth.ivory, `
        ..........kkk..kkkk
        ........kkdddkkddddkk
        .......kddndddddddnddkk
        ......kddndddddnddddnddk
        ......kddddddddddndddddk
        .....kdddndddndddddnddddk
        .....kdddddddddddddddkkdk
        ......kddrrrrrrrrrrrdkrrkk
        ......krrrrrrrrrrrrrrkrrrrk
        ......krruuuuuuuuuuurkrrukk
        .......kksffffffffffsskuk
        .......kdfffffffssssssdk
        ......usduukksfffskuusdsu
        ......ussffikksffsikksfsu
        ......ussfffffsffssfffssu
        .......usfffffsffssfffsu
        .......usfffssfffsuuufsu
        .......usfffffuuusffffsu
        ........usfssfffffssfsu
        ........usffsuiiiusffsu
        .........usfffusssffsu
        ..........ussfffffssu
        ..........kuussssuusk
        .........kLAuusssusALk
        .......kkLLLAuusuuALLLkk
        .....kkALLLLLAusuALLLLAakk
        ...kkALLLLLLLLAuALLLLAaaAAkk
        ..kLLLAALLLLLLLALLLLAaaaALLAk
        .kLLLAAAALLLLLLLLLAAaaaAALLLAk
        kLLAAAAAAALLLLLLAAaaaAAAALLLAk
        kLAAAaaAAAALLLAAaaAAAggAAAaAAk
        kAAAaaaAAAAAAAaaAAAAAggAAaaaAk`),

    // Mechanic: tool goggles pushed up over curls, oil streak, boiler bib.
    mechanic: plate(skin.warm, cloth.blue, `
        ...........kk..kkk
        .........kksskkusskk
        ........ksffssuusffskk
        .......kusssussusssussk
        ......kussuuuusssuussusk
        .....kusskkkkkkkkkkkkssuk
        .....kukkgggggkkgggggkkuk
        .....kgggbiibgddgbiibgggk
        .....kddgbbbbgddgbbbbgddk
        ......kdkgggggkkgggggkdk
        ......kukssssfffssssusuk
        ......kussufffffssuusssk
        .....usssuukkffsfsukksssu
        .....usssffikffsfsikffssu
        ......usfffffffssssffssu
        ......usffduffsffssffssu
        .......usddfffsuuussssu
        .......ussdffffffffsssu
        ........ussfffuusuussuk
        ........kussfffsssssuk
        .........kuussffffsuu
        .........kuuuussssusu
        ........kduussuuususk
        ......kkdAddsssssuddAkk
        ....kkssLAdddsssuddAALssk
        ...kffssLAdddduddddAALssskk
        ..kffffsLAdddddddddAALsssssk
        .kffsssgggggddddddgggggssussk
        kffssssgkigAAAAAAAAigkgsssuusk
        kfsssussgggAAAAAAAAgggssssuusk
        ksssuussAAAALAAAAAALAAAsssuuusk
        kusuuuusAAAAAddddddAAAAsuuuuusk`),

    // Relay operator: close-shaved temple, single optical relay over the
    // right eye, cable disappearing into a tall protective collar.
    operator: plate(skin.bronze, cloth.blue, `
        .....................g
        .............kkkkk...d
        ...........kkdddddkk.d
        .........kkddnnnddddkk
        ........kdddddddddkkssk
        .......kddddddddkssffssk
        .......kddddddkssffffssk
        .......kddddkssfffffsssdk
        .......kddkssfffffsusssdk
        ......kdddsuuffffusuuusddk
        ......kdssukkfffkkgggkkddk
        ......usssfikfsfkbiibbgddk
        ......ussfffffsfkbbbbbgddk
        ......kusfffffsfkkbbbgkddk
        .......usfffffsffsukkuddkk
        .......usfffffsfsussssdk
        ........usffffsuussssdk
        ........usfffffffsssdk
        .........usffuussussdk
        ........kussfffffssduk
        .......kLkussfffssuduAk
        .......kLAkuuussuuudAAk
        .......kLAAddkuukddAAAk
        ......kLLAAAddkkddAAAALk
        ....kkLAAAAdddkkddAAAAALkk
        ...kLAAAAAddddkkdddAAAAAALkk
        ..kLAAAAAdddAAkkAAdddAAAAALAk
        .kLAAAAAdddAAAkkAAAdddAAAAALAk
        kLAAAAAdddAAAAkkAAAAdddAAAAAAk
        kAAAAadddAAAAAkkAAAAAdddAAaaAk
        kAAAadddAAAAAAkkAAAAAAdddAaaAk
        kaaadddAAAAAAAkkAAAAAAAdddaaak`),

    // Dispatch clerk: precise centre part, boxy spectacles and a narrow tie.
    clerk: plate(skin.warm, cloth.ivory, `
        ............kkkkkkk
        ..........kkdnndkddkk
        ........kkdnnddknddddk
        .......kdnnnddkfknndddk
        .......kddddkfffsdkndddk
        ......kddddksffffsdkdddk
        ......kdddksffffffsdkddk
        ......kddksffffffffskddk
        ......kddsuussffssuuskdk
        ......kdgggggggssggggggk
        ......uggfsikfgggfsikfgsu
        ......usgffkkfgsgffkkfgsu
        ......usgggggggssggggggsu
        .......usfffffsffssffsu
        .......usfffffsffssffsu
        ........usffffsffusfsu
        ........usfffffuusffsu
        .........usffffffffsu
        .........usffuusuffsu
        ..........usfffffssu
        ..........kussffssuk
        ..........kuussssusk
        .........kLAussssuALk
        ........dALLAussuALLAd
        ......ddnALLLAuuALLLAndd
        ....ddnnnALLLLrrLLLLAnnndd
        ...dnnnddALLLrrrrLLLAddnnnd
        ..dnnndddAALrruurLAAAdddnndd
        .dnnnddddAAArrurAAAAddddnnndd
        dnnnddddddAArurAAAddddnnnnndd
        dnndddddddArrurAAdddddiggnnddd
        dnddddddddarrrurAddddddiignnddd`),

    // Archive master: the twin spools, tape well and write-protect tabs of
    // a port recording cartridge. Sales uses a rubber seal on a docket.
    archive: plate(skin.warm, cloth.blue, `
        .
        .
        .
        .
        .
        .....kkkkkkkkkkkkkkkkkkkkkk
        ....kLLLLLLLLLLLLLLLLLLLLLAk
        ...kLAAAAAAAAAAAAAAAAAAAAAAdk
        ...kLAgdAAAAAAAAAAAAAAAAdgAdk
        ...kLAAdddddddddddddddddddAdk
        ...kLAdddgggddddddddgggdddAdk
        ...kLAddgiiigddddddgiiigddAdk
        ...kLAdgiiiddgkkkkgddiiigdAdk
        ...kLAdgidkdggiiiiggdkdigdAdk
        ...kLAdgidddggggggggdddigdAdk
        ...kLAdgdiidggkkkkggdiidgdAdk
        ...kLAddgiiigddddddgiiigddAdk
        ...kLAdddgggddddddddgggdddAdk
        ...kLAAdddddddddddddddddddAdk
        ...kLAAAAAAAAAAAAAAAAAAAAAAdk
        ...kLAAdddLLLLLLLLLLLLddAAAdk
        ...kLAdddLAAAAAAAAAAAALddAAdk
        ...kLAddLAAddggggggddAALddAdk
        ...kdgddAAdkkggggggkkdAAddgdk
        ....kdddAAddddddddddddAAdddk
        .....kkkkkkkkkkkkkkkkkkkkkk`),
    sales: plate(skin.warm, cloth.red, `
        .
        .............kkkkkkk
        ...........kkLLLLLLAkk
        ..........kLLAAAAAAAaak
        ..........kLAAAAAAAaaak
        ..........kaAAAAAAaaaak
        ...........kkaaaaaaakk
        .............kgssggk
        .............kgsssgk
        .............kgsssgk
        ............kgfsssggk
        ..........kkggggssgggkk
        .......kkkLLLLLLLLAAAAAkkk
        ......kLLAAAAAAAAAAAAAAAaak
        ......kLAAAAAAAAAAAAAAAaaak
        ......kaaaaaaaaaaaaaaaaaaak
        ......kdddddddddddddddddddk
        .......kkkkkkkkkkkkkkkkkkk
        .
        ........kkkkkkkkkkkkkkkkk
        .......kiiiiiiiiiiiiiiiink
        ......kiiinnnnniiiAAAiiink
        .....kiiiiiiiiiiiALLAAiink
        ....kiiinnnnnniiALiiAAink
        ...kiiiiiiiiiiiAAiiAAiink
        ..kiiinnnnnniiAAAiiAAink
        .kiiiiiiiiiiiiiAAAAAiink
        .knnnnnnnnnnnnnnnnnnnnk
        ..kkkkkkkkkkkkkkkkkkkk`),

    // An empty seat on the channel. Use this whenever a name is claimed
    // but not confirmed, including the copilot who answers to Ren.
    unknown: plate(skin.warm, cloth.ivory, `
        ................................
        ................................
        ................................
        ................................
        ................................
        ................................
        ...........kkkkkkkkkkkk.........
        .........kkiiiiiiiiiiiikk.......
        ........kiiinnnnnnnnnniiik......
        .......kiinnkkkkkkkkkknniik.....
        .......kink...........knik......
        .......kik.............kik......
        .......kik.............kik......
        .......kkk.............kkk......
        .......................kik......
        ......................kiik......
        .....................kiink......
        ....................kiinnk......
        ...................kiinnk.......
        ..................kiinnk........
        .................kiinnk.........
        .................kiink..........
        .................kikk...........
        .................kkk............
        ................................
        .................kkk............
        ................kiink...........
        ................kiink...........
        .................kkk............
        ................................
        ................................
        ................................`),
} satisfies Record<Exclude<PortraitId, 'ren-recording'>, PortraitPlate>;

export function buildPortrait(id: PortraitId): TrixelSprite {
    // Past Ren keeps her face on the recording. Present claims do not.
    const plateId = id === 'ren-recording' ? 'ren' : id;
    const { colors, rows, cellSize } = plates[plateId];
    const inks: Record<string, RGB> = { ...colors };
    if (id === 'ren-recording') {
        // The archive monitor reproduces Ren's face in blue phosphor.
        for (const [mark, [r, g, b]] of Object.entries(colors)) {
            const light = (r * 0.30 + g * 0.59 + b * 0.11) / 255;
            inks[mark] = light < 0.44 ? mix(ink, glass, light / 0.44)
                : mix(glass, cream, (light - 0.44) / 0.56);
        }
    }
    const size = PORTRAIT_SIZE;
    const pixels = new Uint8ClampedArray(size * size * 4);
    rows.forEach((row, y) => {
        [...row].forEach((mark, x) => {
            if (mark !== '.') {
                fillRect(pixels, size, size, x * cellSize, y * cellSize, cellSize, cellSize, inks[mark]);
            }
        });
    });
    return { width: size, height: size, pixels };
}
