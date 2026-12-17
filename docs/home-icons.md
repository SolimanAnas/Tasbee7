# Home icons

The home card icons come from one 5 × 5 sheet,
`icons/home/source/home-icons-sheet.webp` (1254 × 1254, lossless, transparent).
`scripts/cut-home-icons.py` cuts it into `icons/home/<name>.webp`:

```sh
python3 scripts/cut-home-icons.py icons/home/source/home-icons-sheet.webp icons/home
```

The icons nearly touch, so the script finds each one as the opaque shapes whose
centre falls in its cell, cuts it from one square size for every icon (the largest
icon plus a margin, so their sizes stay relative to each other) and saves it at
256 × 256 for the home grid and the azkar sheet. It needs Pillow, NumPy and SciPy.

## Sheet layout (row by row, right to left in the app, left to right in the file)

| Row | 1         | 2          | 3              | 4              | 5          |
| --- | --------- | ---------- | -------------- | -------------- | ---------- |
| 1   | radio     | audio      | tajweed        | takrar         | khatma     |
| 2   | ruqyah    | morning    | night          | hisn           | duaa       |
| 3   | salah     | sleeping   | masbaha        | thabat         | qibla      |
| 4   | video     | hadith     | nahw           | nawawi         | qudsi      |
| 5   | downloads | (settings) | (achievements) | (prayer times) | (language) |

Cells in brackets have no home card yet, so the script skips them. The bottom bar
keeps its line icons.
