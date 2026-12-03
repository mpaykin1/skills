import hashlib, json, tempfile, unittest, zipfile
from pathlib import Path
import meta_pack
import verify_pack

class NamespaceConflicts(unittest.TestCase):
    def pack(self, path, names):
        payload = b"fixture"
        h = hashlib.sha256(payload).hexdigest()
        obj = f"objects/{h[:2]}/{h}"
        m = dict(schema="meta-asset-pack-v1", asset_id="fixture", revision="1", producer="test", rights="test", approval="candidate", visibility="private", entries=[dict(name=n, path=obj, sha256=h, bytes=len(payload)) for n in names])
        with zipfile.ZipFile(path, "w") as z:
            z.writestr("manifest.json", json.dumps(m))
            z.writestr(obj, payload)
    def test_conflicts(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d)/"pack.zip"
            for names, error in [(("models/Fox.glb", "models/fox.glb"), "duplicate logical path"), (("models/fox", "models/fox/glb"), "file/directory conflict")]:
                for order in (names, names[::-1]):
                    with self.subTest(names=order):
                        self.pack(path, order)
                        for verify in (meta_pack.verify, verify_pack.verify):
                            with self.assertRaisesRegex(ValueError, error):
                                verify(path)
    def test_valid_shared_object(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d)/"pack.zip"
            self.pack(path, ("models/fox.glb", "models/wolf.glb", "models/fox/texture.png"))
            meta_pack.verify(path)
            result = verify_pack.verify(path)
            self.assertEqual((result["records"], result["objects"]), (3, 1))

if __name__ == "__main__":
    unittest.main()
