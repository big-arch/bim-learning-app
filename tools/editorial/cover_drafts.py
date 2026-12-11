"""Local, opt-in Nano Banana 3 lesson cover workflow; no API or publishing."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import sys

from PIL import Image, ImageOps

MODEL = "gemini-nano-banana-3"
ROOT = Path(__file__).resolve().parents[2]
MAX_BYTES = 20 * 1024**2
MAX_PIXELS = 20_000_000
SUBJECTS = {
    "bim-01": "A fictional architectural massing block with floating colored abstract data chips.",
    "navis-01": "Three distinct abstract translucent volumes nested on an editorial display plinth.",
    "civil-01": "A sculpted fictional terrain ribbon with abstract layered relief on a display plinth.",
}


def prompt(lesson):
    return (
        "Nano Banana 3: create a decorative 16:9 lesson cover for BIM Academy. "
        f"{SUBJECTS[lesson]} "
        "Clean isometric studio illustration, dark navy background with violet and teal accents, "
        "one centered hero object with generous safe margins for cropping. "
        "Invented subject only, no real building or infrastructure, engineering diagram, "
        "CAD screenshot, construction drawing, map, dimensions, grid, scale, "
        "labels, text, logos, or technical claims."
    )


def destination(path, lesson):
    folder = path.expanduser().resolve()
    if ROOT in (folder, *folder.parents) or any(
        (ancestor / ".git").is_file() or (ancestor / ".git" / "HEAD").is_file() or (ancestor / ".git").is_symlink()
        for ancestor in (folder, *folder.parents)
    ):
        raise ValueError("Для черновиков нужна закрытая локальная папка вне Git и сайта.")
    target = folder / f"{lesson}.draft"
    if target.exists() or target.is_symlink():
        raise ValueError("Черновик уже есть: выбери отдельную папку для новой версии.")
    return target


def clean_preview(path):
    with path.open("rb") as file:
        raw = file.read(MAX_BYTES + 1)
    if not 0 < len(raw) <= MAX_BYTES:
        raise ValueError("Изображение должно быть не больше 20 МиБ.")
    with Image.open(io.BytesIO(raw)) as image:
        if image.format not in {"PNG", "JPEG", "WEBP"} or getattr(image, "is_animated", False):
            raise ValueError("Только одно изображение PNG, JPEG или WebP.")
        if image.width * image.height > MAX_PIXELS:
            raise ValueError("Изображение должно быть не больше 20 мегапикселей.")
        image = ImageOps.exif_transpose(image).convert("RGB")
        if abs(image.width / image.height / (16 / 9) - 1) > 0.02:
            raise ValueError("Нужна горизонтальная обложка 16:9 (допуск 2%).")
        if image.width < 640 or image.height < 360:
            raise ValueError("Нужна обложка не меньше 640×360.")
        image.thumbnail((1600, 900), Image.Resampling.LANCZOS)
        # A fresh image does not retain EXIF, embedded text, or the source profile.
        clean = Image.new("RGB", image.size)
        clean.paste(image)
        stream = io.BytesIO()
        clean.save(stream, "PNG", optimize=True)
        return stream.getvalue()


def import_cover(lesson, source, out):
    target = destination(out, lesson)
    preview = clean_preview(source)
    manifest = {
        "lesson": lesson,
        "model": MODEL,
        "kind": "ai_editorial_cover_not_technical",
        "state": "review_required",
        "publish": False,
        "verified_origin": False,
        "sha256": hashlib.sha256(preview).hexdigest(),
    }
    target.parent.mkdir(parents=True, exist_ok=True)
    target.mkdir()  # Exclusive: a second run cannot overwrite an earlier draft.
    image_path = target / "preview.png"
    manifest_path = target / "manifest.json"
    try:
        image_path.write_bytes(preview)
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
                                 encoding="utf-8")
    except OSError:
        image_path.unlink(missing_ok=True)
        manifest_path.unlink(missing_ok=True)
        target.rmdir()
        raise
    return target


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    command = parser.add_subparsers(dest="action", required=True)
    prompt_parser = command.add_parser("prompt", help="Показать подготовленный безопасный промпт.")
    prompt_parser.add_argument("lesson", choices=SUBJECTS)
    import_parser = command.add_parser("import", help="Сохранить локальный черновик на проверку.")
    import_parser.add_argument("lesson", choices=SUBJECTS)
    import_parser.add_argument("--image", type=Path, required=True)
    import_parser.add_argument("--out", type=Path, required=True)
    import_parser.add_argument("--confirm-generated-cover", action="store_true", required=True,
                               help="Подтверждаю, что это сгенерированная обложка, не схема.")
    args = parser.parse_args(argv)
    try:
        print(prompt(args.lesson) if args.action == "prompt"
              else import_cover(args.lesson, args.image, args.out))
    except (OSError, ValueError, Image.DecompressionBombError) as error:
        print(f"Черновик не сохранён: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
