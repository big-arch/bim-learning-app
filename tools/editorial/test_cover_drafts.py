"""Offline CLI tests; only generated, synthetic PNG files are used."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib
import json
import subprocess
import sys
import unittest

from PIL import Image, PngImagePlugin

SCRIPT = Path(__file__).with_name("cover_drafts.py")


class CoverDrafts(unittest.TestCase):
    def setUp(self):
        self.directory = TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)
        self.image = self.root / "source.png"
        metadata = PngImagePlugin.PngInfo()
        metadata.add_text("private", "should not travel")
        Image.new("RGB", (640, 360)).save(self.image, pnginfo=metadata)
        self.out = self.root / "private"
        self.command = [sys.executable, str(SCRIPT)]

    def cli(self, *args):
        return subprocess.run(self.command + list(map(str, args)), capture_output=True,
                              text=True, timeout=10)

    def importer(self, *extra, image=None, out=None):
        return self.cli("import", "bim-01", "--image", image or self.image, "--out", out or self.out,
                        *extra)

    def test_prompt_approved_lesson_outputs_only_text(self):
        result = self.cli("prompt", "bim-01")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("decorative", result.stdout)
        self.assertIn("16:9", result.stdout)
        self.assertFalse(self.out.exists())

    def test_unknown_lesson_requires_curated_prompt(self):
        result = self.cli("prompt", "confidential drawing foo")
        self.assertEqual(result.returncode, 2)

    def test_project_source_flag_is_unrecognized(self):
        self.assertEqual(self.cli("prompt", "bim-01", "--source", "drawing.rvt").returncode, 2)

    def test_import_requires_explicit_provenance(self):
        self.assertNotEqual(self.importer().returncode, 0)
        self.assertFalse(self.out.exists())

    def test_import_is_review_only_and_strips_metadata(self):
        result = self.importer("--confirm-generated-cover")
        self.assertEqual(result.returncode, 0, result.stderr)
        path = self.out / "bim-01.draft"
        image = path / "preview.png"
        with Image.open(image) as checked:
            self.assertFalse(checked.info)
            self.assertEqual(checked.size, (640, 360))
        manifest = json.loads((path / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["model"], "gemini-nano-banana-3")
        self.assertEqual(manifest["state"], "review_required")
        self.assertIs(manifest["publish"], False)
        self.assertIs(manifest["verified_origin"], False)
        self.assertEqual(manifest["sha256"], hashlib.sha256(image.read_bytes()).hexdigest())
        self.assertEqual(self.importer("--confirm-generated-cover").returncode, 1)

    def test_rejects_svg_renamed_png_and_wrong_aspect(self):
        fake = self.root / "drawing.png"
        fake.write_text("<svg/>", encoding="utf-8")
        self.assertEqual(self.importer("--confirm-generated-cover", image=fake).returncode, 1)
        Image.new("RGB", (700, 700)).save(fake)
        self.assertEqual(self.importer("--confirm-generated-cover", image=fake).returncode, 1)
        self.assertFalse(self.out.exists())

    def test_rejects_checkout_and_symlink_to_checkout(self):
        checkout = self.root / "checkout"
        checkout.mkdir()
        (checkout / ".git").write_text("gitdir: fake", encoding="utf-8")
        alias = self.root / "alias"
        alias.symlink_to(checkout, target_is_directory=True)
        for target in (SCRIPT.resolve().parents[2] / "private-Academy-test", alias / "assets"):
            self.assertEqual(self.importer("--confirm-generated-cover", out=target).returncode, 1)
            self.assertFalse(target.exists())


if __name__ == "__main__":
    unittest.main()
