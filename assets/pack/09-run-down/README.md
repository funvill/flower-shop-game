# More of the run-down town

As the town runs down, the same few pictures repeat at every spot: one boarded window on every window, one boarded
door, two roof holes, four weeds and a dead shrub. These are more of each, so no two spots side by side look alike.
The game takes whatever exists and steps through them; nothing else is needed.

All of it is **sad, not frightening**: neglect, not horror; things left to ruin, not rubbish heaps. No skulls, no
dead animals, nothing broken violently.

Drawn at: window 40x36 (meadow) / 50x60 (street), door 50x60 / 96x110, roof patch 90x60, weeds and things left lying
70x50.

**Best tool:** Gemini or ChatGPT. One new chat per prompt.

## Steps

1. `PROMPT-1-windows.txt` → `boarded-windows.png`
2. `PROMPT-2-doors.txt` → `boarded-doors.png`
3. `PROMPT-3-roofs.txt` → `roof-more.png`
4. `PROMPT-4-weeds.txt` → `weeds-more.png`
5. `PROMPT-5-left-lying.txt` → `litter.png`

## Accept it only if

- The count asked for, in the rows asked for, every one different, none touching.
- They match the window, door and roof shapes of the cottages in `attach/1` and `attach/2`, and the look of what is
  there now (`attach/3` to `attach/5`): the same pixels and soft painted shading.

## Save what you accept as

- `boarded-windows.png`
- `boarded-doors.png`
- `roof-more.png`
- `weeds-more.png`
- `litter.png`

in `assets/generated/` (any of .png, .jpg, .webp), then run `npm run cut`.
