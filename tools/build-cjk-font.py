#!/usr/bin/env python3
"""
Build the self-hosted CJK serif subset used by Claudy.

It collects all CJK characters currently used by the generated site plus the
3500 common Chinese characters, then subsets Noto Serif SC (variable) to WOFF2.

Usage:
    python themes/claudy/tools/build-cjk-font.py
    python themes/claudy/tools/build-cjk-font.py --font /path/to/NotoSerifSC-VF.ttf

Requires: fonttools, brotli.
"""
from __future__ import annotations

import argparse
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
THEME = Path(__file__).resolve().parents[1]
DEFAULT_FONT = Path(r"C:\Windows\Fonts\NotoSerifSC-VF.ttf")
COMMON_CHARS = Path(__file__).with_name("data") / "common-3500.txt"
OUTPUT = THEME / "source" / "fonts" / "claudy-serif-sc.woff2"

EXTRA_PUNCTUATION = "，。！？；：、“”‘’（）《》〈〉【】〔〕…—～·「」『』￥％＃＠＆＊＋－＝／＼｜＜＞"


def read_text(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        return ""


def collect_characters() -> set[str]:
    chars: set[str] = set(read_text(COMMON_CHARS))
    chars.update(EXTRA_PUNCTUATION)

    globs = [
        (ROOT / "public", "**/*.html"),
        (ROOT / "source", "**/*.md"),
        (THEME / "languages", "**/*.yml"),
    ]

    for base, pattern in globs:
        if not base.exists():
            continue
        for path in base.glob(pattern):
            chars.update(read_text(path))

    for path in [ROOT / "_config.yml", ROOT / "_config.claudy.yml", THEME / "_config.yml"]:
        chars.update(read_text(path))

    return {
        char
        for char in chars
        if ord(char) >= 0x2E80 or char in EXTRA_PUNCTUATION
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--font", type=Path, default=DEFAULT_FONT)
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()

    if not args.font.exists():
        print(f"Font not found: {args.font}", file=sys.stderr)
        return 1

    try:
        from fontTools import subset
    except ImportError:
        print("Missing fonttools. Run: python -m pip install fonttools brotli", file=sys.stderr)
        return 1

    chars = collect_characters()
    if not chars:
        print("No CJK characters collected.", file=sys.stderr)
        return 1

    args.output.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.NamedTemporaryFile("w", encoding="utf-8", suffix=".txt", delete=False) as handle:
        handle.write("".join(sorted(chars)))
        chars_path = Path(handle.name)

    try:
        subset.main([
            str(args.font),
            f"--text-file={chars_path}",
            f"--output-file={args.output}",
            "--flavor=woff2",
            "--layout-features=*",
            "--name-IDs=*",
            "--name-languages=*",
            "--no-hinting",
        ])
    finally:
        chars_path.unlink(missing_ok=True)

    size = args.output.stat().st_size
    print(f"Collected {len(chars)} CJK characters")
    print(f"Wrote {args.output} ({size / 1024 / 1024:.2f} MiB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
