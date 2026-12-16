# Pet animations (RF-V1-04)

Each pet can have an animation sheet here: `<pet>.png` + `<pet>.json`.
The app uses it when it exists and falls back to the still sprite in `../<pet>.png`.

The sheets in this folder were generated from the still sprites by `tools/sprites.py`
(4 frames: 2 idle + 2 happy). It never overwrites a sheet that is already here.

States the app asks for: `idle` (house, album), `happy` (approved task, cuddle),
`sad` (pet missing the kid), `sleep` (night background) and `party` (the pet missed you).
A missing state falls back to a close one (sad/sleep → idle, party → happy).

## Using a pack from itch.io (e.g. the "Cute Capybara" by Kalengo Phiri)

1. Download the pack on its page (kalengophiri.itch.io/cute-capybara). It is "pay what you want":
   to get it for free, click the download button and then "No thanks, just take me to the downloads".
2. Extract `Capybara.rar` in a folder **outside** this repository (e.g. `~/Downloads/Capybara`).
3. Look at the strips: note the frame size (e.g. 32x32) and which row faces sideways.
4. Build the sheet (example; adjust file names, row and size to the pack):

```bash
python3 tools/pet_sheet.py capi --frame 32x32 --density 2 --flip \
  idle=~/Downloads/Capybara/Idle.png:2  happy=~/Downloads/Capybara/Happy.png:2 \
  sad=~/Downloads/Capybara/Sad.png:2    sleep=~/Downloads/Capybara/Sleep.png:2 \
  party=~/Downloads/Capybara/Party.png:2 \
  --credit "Kalengo Phiri — Cute Capybara" --url https://kalengophiri.itch.io/cute-capybara \
  --license "itch.io asset license"
```

   `--flip` mirrors it (the built-in pets look to the left). The credit appears on the Credits screen.
5. Open the app. If an accessory sits off, fix `"anchors"` in `capi.json` and run `python3 tools/sprites.py`.

License of that pack: use in shipped games is allowed; **redistributing, reselling or re-uploading
the files is not**, nor using them to train AI or for NFTs. So keep the original pack out of any
public repository; the sheet built into the app is fine to ship. To go back to the built-in art,
delete `capi.png`/`capi.json` and run `python3 tools/sprites.py`.
