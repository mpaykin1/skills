import hashlib, json, tempfile, unittest, zipfile
from pathlib import Path
from verify_pack import verify

class LogicalPaths(unittest.TestCase):
    def pack(self, names):
        data = b'fixture'
        h = hashlib.sha256(data).hexdigest()
        p = f'objects/{h[:2]}/{h}'
        m = dict(schema='meta-asset-pack-v1', asset_id='fixture', revision='1',
                 producer='test', rights='test', approval='candidate', visibility='private',
                 entries=[dict(name=n, path=p, sha256=h, bytes=len(data)) for n in names])
        with tempfile.TemporaryDirectory() as d:
            path = Path(d)/'pack.zip'
            with zipfile.ZipFile(path, 'w') as z:
                z.writestr('manifest.json', json.dumps(m))
                z.writestr(p, data)
            return verify(path)

    def test_alias(self):
        for alias in ('models/./fox.glb', 'models//fox.glb'):
            with self.subTest(alias=alias), self.assertRaisesRegex(ValueError, 'logical path'):
                self.pack(['models/fox.glb', alias])

    def test_shared_object(self):
        result = self.pack(['models/fox.glb', 'models/wolf.glb'])
        self.assertEqual((result['records'], result['objects']), (2, 1))

if __name__ == '__main__':
    unittest.main()
