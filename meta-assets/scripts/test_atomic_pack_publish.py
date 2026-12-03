import errno
import json
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch
import meta_pack

class AtomicPublish(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        p = Path(self.tmp.name)
        self.root = p / 'src'
        self.root.mkdir()
        (self.root / 'fox.glb').write_bytes(b'synthetic fox')
        self.recipe = p / 'recipe.json'
        self.recipe.write_text(json.dumps(dict(project_id='test', asset_id='fox', revision='1', producer='test', rights='test', visibility='private', approval='candidate', dependencies=[], parent_manifest_sha256=None)))
        self.out = p / 'out.zip'

    def build(self):
        return meta_pack.build(self.root, self.recipe, self.out)

    def test_interruption(self):
        # Only inject faults at final publication, never zipfile's own
        # compression/copy operations. Exercise both legacy and atomic paths.
        real_copy = meta_pack.shutil.copyfileobj
        real_verify = meta_pack.verify
        publication = False
        def verified(path):
            nonlocal publication
            result = real_verify(path)
            publication = path != self.out
            return result
        def partial_copy(src, dst, *args, **kwargs):
            if publication and getattr(dst, 'name', None) == str(self.out):
                dst.write(src.read(8))
                raise OSError(errno.EIO, 'interrupted')
            return real_copy(src, dst, *args, **kwargs)
        def interrupted_link(src, dst, *args, **kwargs):
            self.assertTrue(publication)
            self.assertEqual(Path(dst), self.out)
            self.assertFalse(self.out.exists())
            raise OSError(errno.EIO, 'interrupted')
        with patch.object(meta_pack, 'verify', side_effect=verified), patch.object(meta_pack.shutil, 'copyfileobj', side_effect=partial_copy), patch.object(meta_pack.os, 'link', side_effect=interrupted_link):
            with self.assertRaises(OSError):
                self.build()
        self.assertFalse(self.out.exists())

    def test_competing_output(self):
        verify = meta_pack.verify
        def compete(path):
            result = verify(path)
            if path != self.out:
                self.out.write_bytes(b'competitor')
            return result
        with patch.object(meta_pack, 'verify', side_effect=compete):
            with self.assertRaises(FileExistsError):
                self.build()
        self.assertEqual(self.out.read_bytes(), b'competitor')

    def test_success(self):
        m, h = self.build()
        self.assertEqual((m, h), meta_pack.verify(self.out))
        with zipfile.ZipFile(self.out) as z:
            self.assertEqual(z.read(m['entries'][0]['path']), b'synthetic fox')

if __name__ == '__main__':
    unittest.main()
