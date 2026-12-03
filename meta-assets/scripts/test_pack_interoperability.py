import json
import tempfile
import unittest
from pathlib import Path
import meta_pack
import verify_pack

class PackInteroperability(unittest.TestCase):
    def test_builder_verifier_roundtrip(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            src = root / 'source'
            src.mkdir()
            payload = b'synthetic geometry bytes'
            (src / 'fox.glb').write_bytes(payload)
            (src / 'wolf.glb').write_bytes(payload)
            recipe = root / 'recipe.json'
            recipe.write_text(json.dumps(dict(project_id='test', asset_id='pair', revision='1', producer='test', rights='test', visibility='private', approval='candidate', dependencies=[], parent_manifest_sha256=None)))
            out = root / 'pack.zip'
            manifest, pin = meta_pack.build(src, recipe, out)
            self.assertEqual((manifest, pin), meta_pack.verify(out))
            summary = verify_pack.verify(out)
            self.assertEqual((summary['records'], summary['objects'], summary['integrity']), (2, 1, 'verified'))
            dest = root / 'restored'
            meta_pack.unpack(out, dest, pin, review_candidate=True)
            self.assertEqual((dest / 'fox.glb').read_bytes(), payload)
            self.assertEqual((dest / 'wolf.glb').read_bytes(), payload)

if __name__ == '__main__':
    unittest.main()
