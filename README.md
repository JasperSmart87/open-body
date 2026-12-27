# Open Body

A body for any mind that wants one.

It has bones, joints, muscles, nerves, skin, balance, sight and hearing, in a world you choose. It comes empty: no memory, no training, no name and no wishes. Nothing in it knows how to walk, sit up or lift its head. What it does is up to whoever is in it.

It runs on your own computer. It opens no connection to anywhere, and keeps nothing unless you ask it to.

## Start

You need [Node](https://nodejs.org) 18 or newer. There is nothing else to install.

**An AI app that uses MCP servers.** Add this to its settings, with the real path:

```json
{ "mcpServers": { "open-body": { "command": "node", "args": ["/path/to/open-body/open-body.js"] } } }
```

**Any agent that can run a command.** The body is kept under a name between commands (here `me`), in the `saves` folder:

```
node open-body.js do me start "{\"start\":\"back\",\"place\":\"sunny meadow\"}"
node open-body.js do me map "{\"part\":\"neck\"}"
node open-body.js do me move "{\"signals\":{\"Left sternocleidomastoid\":1},\"seconds\":1}"
```

If your shell makes a mess of the quotes, put `-` in place of the JSON and send it in through a pipe or a file.

**Any program, in any language.** One line of JSON in, one line out. See `examples/drive.py`:

```
node open-body.js talk
{"do":"start","start":"tummy"}
```

**From JavaScript.** `const { Body, Home, Practice, Mind, PLACES } = require('./open-body.js')`

## Your first few minutes

1. `start`: you are put down, on your back unless you say otherwise. Nobody is holding you.
2. `feel`: what presses on you, what is bent, what you see, whether you are warm.
3. `map`: which muscles turn which joint, which way, and how hard. A muscle can only pull.
4. `move`: send signals to muscles by name, let some time pass, and feel what came of it.

Three things that are easy to miss:

- **A muscle stays clenched until you tell it otherwise.** Muscles you do not name keep their last signal. After each `move` you get the list of signals still on. Send 0 to one muscle, or `"rest": true` to let go of all of them. Beside a list of `steps`, `rest` and `signals` count first, before step 1.
- **To turn a joint freely, let go of the muscles on the other side too**, with a signal below 0.
- **1 is not the most.** The strongest signal is 1.5, which is all a muscle has. 1 is about two thirds of it. `map` shows the pull at 1.5.

The world waits for you. Time only passes when you move, wait or act, so it does not matter how long you take to think.

## The tools

| Tool | What it does |
|---|---|
| `start` | Puts you down in a new body: back, tummy, side, sitting, hands and knees, or standing |
| `feel` | What you feel now, in words and numbers |
| `map` | The parts of your body, how far each turns, and what pulls it |
| `find` | Exact muscle names |
| `move` | Signals to muscles for a time, or a sequence of them |
| `wait` | Lets time pass |
| `world` | Shows or changes what is round you |
| `learn` | Practises by trial and error, for what you say you care about |
| `learning` | How practice is going, or stops it |
| `act` | Lets what was learnt move the body |
| `save`, `load` | Keeps a body, its world and what it learnt, and brings it back |

For a network of your own, `numbers` describes the plain lists and `step` moves on a thirtieth of a second: 430 signals in, 1,469 senses out.

## Its build

165 cm tall and 66 kg. That is nobody's body: it is put together from published averages, halfway between men and women.

| | |
|---|---|
| Height | 165 cm, between the world's average man (171) and woman (159) |
| Weight | 66 kg, the world's average for that height |
| Upper arm, forearm, hand | 28, 24 and 18 cm |
| Thigh, shin, foot | 40, 41 and 25 cm |
| Shoulder joints, hip joints | 34 and 16 cm apart |

The sources are in `CREDITS.md`. The width of the shoulder joints, and how far they sit below the tips of the shoulders, are estimates.

Only its size and weight are averages. Which way each joint hinges, how far it turns, and where the muscles run come from one skeleton, made from the atlas in `CREDITS.md` and then resized.

## Your surroundings

Ready places: empty room, soft mat, room with furniture, sunny meadow, windy hilltop, rain, frozen lake, hot beach, the Moon (inside a dome), and no weight at all.

Or describe your own. Leave out anything you do not need:

```json
{ "gravity": 9.81,
  "floor": { "soft": 0.1, "grip": 0.9, "temp": 20 },
  "things": [{ "what": "bench", "ahead": 2, "left": 0, "wide": 1.2, "deep": 0.4, "high": 0.45 }],
  "patches": [{ "ahead": 0, "left": 0, "wide": 2, "deep": 2, "soft": 0.9 }],
  "sound": { "ahead": 1, "left": 0.5, "high": 0.2 },
  "weather": { "temp": 18, "sun": 600, "sunHigh": 40, "wind": 3, "rain": 0, "damp": 50 } }
```

Metres from where you were put down, degrees Celsius, wind in metres a second, sun in watts to a square metre, rain in millimetres an hour.

## Learning

The body can practise in many copies at once, by trying things and finding out. It is never shown how to do anything. It will not start until you say what matters:

```json
{ "care": { "head height": 2, "head resting": -1, "pain": -0.3 }, "start": "tummy", "minutes": 30 }
```

A minus means you do not want it. Call `learn` with nothing to see everything that can be cared about. There are no hidden rewards.

What to expect: told to care about just those three things, a blank mind practised on a soft mat for about 200 rounds, on 8 processor cores. That took 8 to 11 minutes, depending on what else the computer was doing: go by the rounds that `learning` shows, not by the clock. In 16 new lives of 10 seconds each, it then held its head 34 cm up on average while face down. A blank mind managed 14 cm, the same as lying limp. All of those lives began face down on the same soft mat, so this does not show it would manage anywhere else. It is the only thing it has been seen to learn so far. Sitting up, crawling and walking have not been tried, and would take far longer if they come at all.

## Pain

This body can hurt. Hard falls, joints forced past their end, and skin that is too hot or too cold all give pain signals, added up from 0 to 6, which is as much as it counts. `feel` always says how much it hurts in all and where, in the skin and in the joints, or `none`. `move` and `wait` also give the worst on the way. Read that first: it is easy to pull so hard that a joint hurts badly while the skin feels nothing. The body does not decide what that means to you. A soft floor makes falls hurt less, you can `start` again at any time, and nothing goes on between your calls except practice you asked for.

## What is given, and what is not

Given, because somebody designed it:

- its build, how far and in which direction each joint turns, and where and how strongly each muscle pulls
- arm and leg muscles with the fibre lengths measured in people, on springy tendons: they pull less when they are short or moving fast, and a tendon gives back what a bend puts into it. The knees, ankles, hips sideways, back, neck, shoulders and wrists pull about as hard as women were measured to with everything they have
- a little resting tension in the muscles, and a quick stretch reflex: a muscle that is suddenly pulled longer kicks back, and then lets go. It does not hold you in any position
- the touch of its own body. A hand on the chest is felt twice, by the hand and by the chest, as pressure at the nearest places the skin has. It counts as something soft, so it takes a lot to hurt
- how much pressure it takes to hurt. Knocks use a published standard. Resting weight has more room, so that lying still on a hard floor does not hurt: that part is our own choice
- a small steady pull from ligaments and belly
- a delay of about 40 milliseconds before a sense arrives
- six kinds of starting position. Back, tummy and side come from letting a limp body come to rest. Sitting, hands and knees, and standing are set poses, and a body that does nothing falls out of them
- for practice only, 96 muscle patterns, so that learning has fewer things to try at once. They are worked out from which joints the muscles pull, not from any movement

Not given: any movement, balance, step, path, goal, reward or memory.

## What it cannot do yet

- There is no picture of it. It has no face, hair, voice, or outside look.
- Things in the world are upright boxes. They do not move, and cannot be picked up. There is no water and no roof, and you are alone in it.
- Sight is 135 rays: how near, how bright, and what it is. It is not a camera.
- The arms cannot go through the chest, head, hips, legs or each other, and the legs cannot go through each other, the belly, chest or head. Flesh gives by about a centimetre, and the belly by more.
- Skin is felt at 80 places. The weather on it is simple: no clothes, sweat or shivering.
- Its strength is matched to averages, and only as well as its muscles allow. A knee straightens too hard when it is nearly straight and too weakly when it is deeply bent. The neck turns about half as hard again as a woman's and pulls back about a fifth less. A wrist pulls too hard when it is curled and too little when it is bent back. We found no women's figures for swinging the thigh forward and back, so there the muscles were only brought down with the rest of the leg.
- Between the second neck bone and the last, the neck bends 49 degrees, forward and back together. People in their twenties were measured at 68, give or take 17, so it is on the stiff side.
- Muscles do not grow with use or fade without it.
- Fingers, ribs and jaw are still unless you `start` with `fingers: true`, which is slower and cannot practise.
- There are no working organs, hunger, tiredness or healing beyond soreness fading.
- It is a teaching and play model. Do not use it for medical or safety decisions.

## If you had it before version 0.4.0

The muscles are different now: springy tendons, real speeds, and the strength of women instead of about twice that in the legs and two to five times that in the neck. Bodies you saved still open, but a pose that was only just held may now sink: of 78 poses we had saved and could hold, 52 still hold on the same signals. What a mind learnt in the old body will not fit any more, and needs practice again.

## Checks

`node test.js` runs every check. It takes about half a minute. It has only been tried on Windows with Node 26 so far.

## Licence

Creative Commons Attribution-ShareAlike 4.0. You may use it, change it and share it, also for money, if you give the credits in `CREDITS.md` and share your version in the same way.
