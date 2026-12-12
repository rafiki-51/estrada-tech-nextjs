"""New local dependency-resolution logic only; no downloads or installation."""
import importlib.util
import pathlib
import unittest

source = pathlib.Path(__file__).parents[1] / "scripts/ci/resolve-image-packages.py"
spec = importlib.util.spec_from_file_location("image_packages", source)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class DebianDependencyTests(unittest.TestCase):
    def test_signed_repository_version_selection(self):
        ordered = ["1.0~rc1", "1.0", "1.0-1", "1.0-1ubuntu2", "1.0-1ubuntu10", "1:0.1"]
        for a, b in zip(ordered, ordered[1:]):
            self.assertLess(module.version_compare(a, b), 0)
            self.assertGreater(module.version_compare(b, a), 0)

    def test_installed_libraries_satisfy_bounds(self):
        self.assertTrue(module.satisfies("2.39-0ubuntu8.8", ">=", "2.34"))
        self.assertFalse(module.satisfies("3.0.13-0ubuntu3.15", ">=", "3.0.13-0ubuntu3.18"))
        self.assertFalse(module.satisfies(None, None, None))

    def test_tilde_epoch_and_numeric_runs(self):
        self.assertEqual(module.version_compare("01:1.000-0", "1:1.0"), 0)
        self.assertLess(module.version_compare("1.~~", "1.~"), 0)
        self.assertGreater(module.version_compare("1.a", "1.1"), 0)

    def test_unsupported_dependency_syntax_rejected(self):
        for text in ["libc6 [amd64]", "bad;command", "../package", "foo (?? 1)"]:
            with self.assertRaises(ValueError):
                module.requirement(text)

    def test_exact_and_epoch_constraints(self):
        self.assertEqual(module.requirement("libssl3t64 (>= 3.0.13)"), ("libssl3t64", ">=", "3.0.13"))
        self.assertFalse(module.satisfies("1:1", "=", "1"))


if __name__ == "__main__":
    unittest.main()
