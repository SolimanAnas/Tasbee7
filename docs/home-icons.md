# Home icons

The home card icons come from one 5 × 5 sheet,
`icons/home/source/home-icons-sheet.webp` (2048 × 2048, lossless, transparent).
`scripts/cut-home-icons.py` cuts it into `icons/home/<name>.webp`:

```sh
python3 scripts/cut-home-icons.py icons/home/source/home-icons-sheet.webp icons/home
```

Each icon is cut from a 300 px square centred on its artwork (scaled with the sheet)
and saved at 256 × 256, so it stays sharp at 3× on the home grid and in the azkar
sheet.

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
