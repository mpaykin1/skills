import hashlib, json, tempfile, unittest, zipfile
from pathlib import Path
import meta_pack
import verify_pack

class SingleLogicalPath(unittest.TestCase):
    def pack(self, path, name):
        payload = b"fixture"
        digest = hashlib.sha256(payload).hexdigest()
        obj = f"objects/{digest[:2]}/{digest}"
        manifest = dict(schema="meta-asset-pack-v1", asset_id="fixture", revision="1", producer="test", rights="test", approval="candidate", visibility="private", entries=[dict(name=name, path=obj, sha256=digest, bytes=len(payload))])
        with zipfile.ZipFile(path, "w") as z:
            z.writestr("manifest.json", json.dumps(manifest))
            z.writestr(obj, payload)
    def test_single_noncanonical_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d)/"pack.zip"
            for name in (".", "models/./fox.glb", "models//fox.glb", "models/fox.glb/", "C:fox.glb", "a\x00b", "a"*1025):
                with self.subTest(name=name):
                    self.pack(path, name)
                    with self.assertRaisesRegex(ValueError, "unsafe logical path"):
                        meta_pack.verify(path)
                    with self.assertRaisesRegex(ValueError, "logical path"):
                        verify_pack.verify(path)
    def test_canonical_accepted(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d)/"pack.zip"
            self.pack(path, "models/fox.glb")
            meta_pack.verify(path)
            self.assertEqual(verify_pack.verify(path)["records"], 1)

if __name__ == "__main__":
    unittest.main()
