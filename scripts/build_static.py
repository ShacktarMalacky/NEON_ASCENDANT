#!/usr/bin/env python3
"""Stage the dependency-free browser game into a clean static hosting directory."""
import argparse
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RUNTIME_FILES = ('index.html', 'manifest.webmanifest', 'sw.js')
RUNTIME_DIRS = ('assets', 'src')

def build(destination: Path) -> None:
    destination = destination.resolve()
    if destination == ROOT or (ROOT in destination.parents and destination != ROOT / 'dist'):
        raise ValueError('Build output must be outside the source tree.')
    if destination.exists():
        shutil.rmtree(destination)
    destination.mkdir(parents=True)
    for name in RUNTIME_FILES:
        source = ROOT / name
        if not source.is_file():
            raise FileNotFoundError(source)
        shutil.copy2(source, destination / name)
    for name in RUNTIME_DIRS:
        source = ROOT / name
        if not source.is_dir():
            raise FileNotFoundError(source)
        shutil.copytree(source, destination / name)
    (destination / '.nojekyll').touch()
    print(f'Static site ready: {destination}')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=ROOT / 'dist', help='Output folder (default: project/dist)')
    build(parser.parse_args().out)
