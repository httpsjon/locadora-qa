#!/usr/bin/env python3
"""Gera um TXT consolidado com os Markdown do repositório e JS de src/ e tests/."""

from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "consolidado_repositorio.txt"

files = [
    *ROOT.rglob("*.md"),
    *ROOT.joinpath("src").rglob("*.js"),
    *ROOT.joinpath("tests").rglob("*.js"),
]

# Exclui dependências/metadados e o próprio arquivo de saída; mantém ordem estável.
files = sorted(
    {
        path
        for path in files
        if path.is_file()
        and not any(part in {".git", "node_modules"} for part in path.relative_to(ROOT).parts)
        and path != OUTPUT
    },
    key=lambda path: path.relative_to(ROOT).as_posix().lower(),
)

with OUTPUT.open("w", encoding="utf-8", newline="\n") as consolidated:
    consolidated.write("CONSOLIDADO DE ARQUIVOS DO REPOSITÓRIO\n")
    consolidated.write("Inclui todos os arquivos .md e arquivos .js em src/ e tests/.\n")
    consolidated.write(f"Total de arquivos: {len(files)}\n")
    consolidated.write("=" * 80 + "\n")

    for path in files:
        relative_path = path.relative_to(ROOT).as_posix()
        consolidated.write(f"\n\n{'=' * 80}\n")
        consolidated.write(f"ARQUIVO: {relative_path}\n")
        consolidated.write(f"{'=' * 80}\n\n")
        consolidated.write(path.read_text(encoding="utf-8"))
        consolidated.write("\n")

print(f"Arquivo gerado: {OUTPUT}")
print(f"Arquivos incluídos: {len(files)}")
