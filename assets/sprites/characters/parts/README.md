# Character parts (look customization)

The app builds each character from two 20x22 layers: `body_<outfit>.png` (drawn first) and
`hair_<style>.png` (drawn on top; it includes the face). The layers are painted with **key colors**
that the app swaps at runtime for the colors the kid picks:

| Key | Color | Becomes |
|---|---|---|
| HAIR | `#FF0000` | hair color |
| HAIR_LIGHT | `#FF7F7F` | hair highlight |
| SKIN | `#00FF00` | skin tone |
| SKIN_SHADE | `#008000` | ears / skin shade |
| BLUSH | `#7FFF7F` | cheeks |
| EYES | `#0000FF` | eye color |
| TOP | `#FFFF00` | shirt / dress |
| TOP_SHADE | `#808000` | shirt shade |
| BOTTOM | `#00FFFF` | skirt / pants |
| BOTTOM_SHADE | `#008080` | skirt shade / socks |
| SHOES | `#FF8000` | shoes |

Any other color (outline, mouth, eye shine, hair clips) is kept as painted.

To repaint a part, keep the 20x22 size and use exactly these key colors.
To add a hair style or outfit, add the PNG here and its id to `LOOK_OPTIONS` in `src/js/content.js`
(and a name in the i18n files). `python3 tools/sprites.py --force` regenerates these files from the
original GDD sprites (it overwrites your edits, so only use it on purpose).
