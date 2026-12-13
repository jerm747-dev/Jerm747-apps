"""Unpack a zip into a folder, refusing anything that could write outside it.

Usage: python3 -I unzip-safe.py <zip> <out-dir> [<dest-dir>]
Prints the folder to copy from: <out-dir>/files, or the single top-level folder inside it
when the zip wraps everything in one folder (e.g. "flowtainment-v3/index.html"). That
wrapper is kept when <dest-dir> already has a folder of the same name (e.g. a zip of "src/").
Skips macOS junk, .git/ and node_modules/, and symlinks. Exits 1 with a reason on bad input.
"""
import os
import stat
import sys
import zipfile

SKIP_PARTS = {"__MACOSX", ".git", "node_modules"}
SKIP_NAMES = {".DS_Store", "Thumbs.db", "desktop.ini"}
MAX_TOTAL = 3 * 1024 ** 3  # 3 GB unpacked


def main(zip_path, out_dir, dest=None):
    root = os.path.realpath(os.path.join(out_dir, "files"))
    os.makedirs(root, exist_ok=True)
    total = 0
    count = 0
    with zipfile.ZipFile(zip_path) as zf:
        for info in zf.infolist():
            name = info.filename.replace("\\", "/")
            parts = [p for p in name.split("/") if p not in ("", ".")]
            if not parts:
                continue
            if name.startswith("/") or ".." in parts or ":" in parts[0]:
                sys.exit(f"Refusing unsafe path in zip: {info.filename}")
            if SKIP_PARTS.intersection(parts) or parts[-1] in SKIP_NAMES:
                continue
            mode = info.external_attr >> 16
            if stat.S_ISLNK(mode):
                continue
            target = os.path.realpath(os.path.join(root, *parts))
            if not target.startswith(root + os.sep):
                sys.exit(f"Refusing unsafe path in zip: {info.filename}")
            if info.is_dir():
                os.makedirs(target, exist_ok=True)
                continue
            total += info.file_size
            if total > MAX_TOTAL:
                sys.exit("Zip unpacks to more than 3 GB; refusing.")
            os.makedirs(os.path.dirname(target), exist_ok=True)
            with zf.open(info) as src, open(target, "wb") as dst:
                while True:
                    chunk = src.read(1 << 20)
                    if not chunk:
                        break
                    dst.write(chunk)
            count += 1
    if count == 0:
        sys.exit("Zip has no files.")
    entries = os.listdir(root)
    wrapped = len(entries) == 1 and os.path.isdir(os.path.join(root, entries[0]))
    if wrapped and not (dest and os.path.isdir(os.path.join(dest, entries[0]))):
        print(os.path.join(root, entries[0]))
    else:
        print(root)


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4):
        sys.exit(__doc__)
    try:
        main(*sys.argv[1:])
    except zipfile.BadZipFile:
        sys.exit("Not a valid zip file.")
