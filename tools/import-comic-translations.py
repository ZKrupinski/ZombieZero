"""Import reviewed JA/EN cells from the Zombie Zero translator workbook.

Requires openpyxl. With no --write this validates and reports without writing.
Only established comic-layer IDs are imported. Blank cells keep the source/draft.
"""
from pathlib import Path
import argparse
import json
import re
from openpyxl import load_workbook

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("workbook", type=Path)
    ap.add_argument("--copy", type=Path, default=Path(__file__).resolve().parents[1]/"dist/comic-copy.js")
    ap.add_argument("--write", action="store_true")
    args = ap.parse_args()
    prefix = "'use strict';\nwindow.ZZComicCopy="
    src = args.copy.read_text(encoding="utf-8")
    if not src.startswith(prefix) or not src.rstrip().endswith(";"):
        raise SystemExit("Unexpected comic copy file format")
    pages = json.loads(src[len(prefix):].strip().rstrip(";"))
    by_id = {key: entry for page in pages.values() for key, entry in page.items()}
    wb = load_workbook(args.workbook, read_only=True, data_only=False)
    sheet = wb["만화 대사·효과음"]
    known, changes, errors = set(), 0, []
    norm = lambda s: re.sub(r"\s+", " ", s.strip())
    for cells in sheet.iter_rows(min_row=5, max_col=6):
        key = cells[0].value
        if key not in by_id:
            continue # Brand labels, props and visual icons stay in the art.
        if key in known:
            errors.append(f"duplicate ID {key}")
            continue
        known.add(key)
        entry = by_id[key]
        original = cells[3].value
        if not isinstance(original,str) or norm(original)!=norm(entry["ko"]):
            errors.append(f"source text changed: {key}")
            continue
        for lang,cell in zip(("ja","en"),cells[4:6]):
            if cell.value is None:
                continue
            if cell.data_type=="f" or not isinstance(cell.value,str):
                errors.append(f"translation must be plain text: {key} {lang}")
                continue
            val=cell.value.strip()
            if val and val!=entry[lang]:
                entry[lang]=val
                changes+=1
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"{len(known)} comic IDs checked; {changes} translation cells changed" + ("" if args.write else " (validation only)"))
    if args.write and changes:
        tmp=args.copy.with_suffix(".tmp")
        tmp.write_text(prefix+json.dumps(pages,ensure_ascii=False,indent=1)+";\n",encoding="utf-8")
        tmp.replace(args.copy)

if __name__=="__main__":
    main()
