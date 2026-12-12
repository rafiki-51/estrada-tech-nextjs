"""Owner-local bootstrap only: authenticate Ubuntu indexes, freeze minimal .debs.

No installation, shell execution, personal keyring or project data upload.
Usage: python scripts/ci/resolve-image-packages.py isolated-directory gpg-path
Existing approved Ubuntu rootfs is required in that directory as rootfs.tar.gz.
Output is a lock plus authenticated packages; recipes install offline later.
"""
import datetime
import email.utils
import hashlib
import json
import lzma
import pathlib
import re
import subprocess
import sys
import tarfile
import urllib.request

ROOTFS_SHA = "e77b6f10c2590cef872b33ee9f635a0e3fd1f57fb074c0e52b5c7f56147a0c86"
SIGNER = "F6ECB3762474EDA9D21B7022871920D1991BC93C"
REPOSITORIES = [
    ("https://archive.ubuntu.com/ubuntu", "noble"),
    ("https://archive.ubuntu.com/ubuntu", "noble-updates"),
    ("https://security.ubuntu.com/ubuntu", "noble-security"),
]


def digest(data):
    return hashlib.sha256(data).hexdigest()


def fields(text):
    result = {}
    current = None
    for line in text.splitlines():
        if line.startswith(" ") and current:
            result[current] += " " + line.strip()
        elif ": " in line:
            current, value = line.split(": ", 1)
            result[current] = value
    return result


def version_compare(a, b):
    # Debian policy version ordering, including epoch, tilde and revision.
    def parts(v):
        epoch, rest = v.split(":", 1) if ":" in v else ("0", v)
        upstream, revision = rest.rsplit("-", 1) if "-" in rest else (rest, "0")
        return int(epoch), upstream, revision

    def compare(x, y):
        def order(c):
            return -1 if c == "~" else 0 if not c or c.isdigit() else ord(c) if c.isalpha() else ord(c) + 256
        while x or y:
            while (x and not x[0].isdigit()) or (y and not y[0].isdigit()):
                cx, cy = x[:1], y[:1]
                delta = order(cx) - order(cy)
                if delta:
                    return 1 if delta > 0 else -1
                x, y = x[1:], y[1:]
            nx, ny = re.match(r"[0-9]*", x)[0], re.match(r"[0-9]*", y)[0]
            ix, iy = int(nx or "0"), int(ny or "0")
            if ix != iy:
                return 1 if ix > iy else -1
            x, y = x[len(nx):], y[len(ny):]
        return 0

    ea, ua, ra = parts(a)
    eb, ub, rb = parts(b)
    return (1 if ea > eb else -1) if ea != eb else compare(ua, ub) or compare(ra, rb)


def requirement(text):
    # Unsupported alternatives/architecture expressions fail closed.
    match = re.fullmatch(r"([a-z0-9][a-z0-9+.-]*)(?::any)?(?: \((>=|<=|=|>>|<<) ([^ )]+)\))?", text.strip())
    if not match:
        raise ValueError("Unsupported dependency expression: " + text)
    return match.groups()


def satisfies(version, op, required):
    if version is None:
        return False
    if op is None:
        return True
    result = version_compare(version, required)
    return {">=": result >= 0, "<=": result <= 0, "=": result == 0,
            ">>": result > 0, "<<": result < 0}[op]


def download(url, target, limit):
    if target.exists():
        data = target.read_bytes()
    else:
        with urllib.request.urlopen(url, timeout=60) as response:
            assert response.url.startswith("https://"), "HTTPS required"
            data = response.read(limit + 1)
        assert len(data) <= limit, "Download limit exceeded"
        target.write_bytes(data)
    assert len(data) <= limit
    return data


def resolve(directory, gpg, reuse_lock=None):
    directory = pathlib.Path(directory).resolve()
    assert directory.is_dir() and not directory.is_symlink()
    rootfs = directory / "rootfs.tar.gz"
    assert digest(rootfs.read_bytes()) == ROOTFS_SHA
    with tarfile.open(rootfs) as archive:
        def member(name):
            m = archive.getmember(name)
            assert m.isfile() and m.size < 1024 * 1024
            return archive.extractfile(m).read()
        keyring = directory / "ubuntu-archive-keyring.gpg"
        keyring.write_bytes(member("usr/share/keyrings/ubuntu-archive-keyring.gpg"))
        status = member("var/lib/dpkg/status").decode()
    installed = {r["Package"]: r["Version"] for r in map(fields, status.split("\n\n"))
                 if "Package" in r and r.get("Status") == "install ok installed"}
    home = directory / "gnupg"
    home.mkdir(exist_ok=True)
    # Git's MSYS GPG requires POSIX absolute paths on Windows.
    def gpg_path(p):
        value = p.as_posix()
        return "/" + value[0].lower() + value[2:] if re.match(r"^[A-Za-z]:/", value) else value
    # Reuse only the exact owner-approved lock: no repeated signatures on the
    # same metadata, and no arbitrary replacement of its trust receipt.
    authenticated = None
    if reuse_lock:
        receipt = pathlib.Path(reuse_lock).read_bytes()
        approved = json.loads(pathlib.Path("security/control-inputs.json").read_bytes())
        assert digest(receipt) == approved["packageLockSha256"]
        authenticated = json.loads(receipt)
        assert authenticated["status"] == "AUTHENTICATED" and authenticated["rootfsSha256"] == ROOTFS_SHA
    packages, indexes = {}, []
    for base, suite in REPOSITORIES:
        release_path = directory / (suite + "-InRelease")
        release = download(base + "/dists/" + suite + "/InRelease", release_path, 1024 * 1024)
        if authenticated:
            prior = next(r for r in authenticated["repositories"] if r["suite"] == suite and r["base"] == base)
            assert prior["signer"] == SIGNER and prior["inReleaseSha256"] == digest(release), "Authenticated metadata changed: reverify separately"
        else:
            result = subprocess.run([gpg, "--homedir", gpg_path(home), "--batch", "--no-auto-key-retrieve",
                                     "--no-default-keyring", "--keyring", gpg_path(keyring),
                                     "--status-fd", "1", "--verify", gpg_path(release_path)], capture_output=True)
            (directory / (suite + "-signature.log")).write_bytes(result.stdout + result.stderr)
            assert result.returncode == 0 and ("[GNUPG:] VALIDSIG " + SIGNER).encode() in result.stdout, "Archive signature/identity failed"
        meta = fields(release.decode())
        now = datetime.datetime.now(datetime.timezone.utc)
        date = email.utils.parsedate_to_datetime(meta["Date"])
        assert date <= now + datetime.timedelta(hours=1), "Future metadata"
        if "Valid-Until" in meta:
            assert now < email.utils.parsedate_to_datetime(meta["Valid-Until"]), "Expired metadata"
        if suite != "noble":
            assert now - date < datetime.timedelta(days=7), "Stale update/security metadata"
        path = "main/binary-amd64/Packages.xz"
        rows = [line.split() for line in release.decode().splitlines()]
        hashes = [r for r in rows if len(r) == 3 and r[2] == path and len(r[0]) == 64]
        assert len(hashes) == 1
        expected, size, _ = hashes[0]
        packed = download(base + "/dists/" + suite + "/" + path, directory / (suite + "-Packages.xz"), 32 * 1024 ** 2)
        assert len(packed) == int(size) and digest(packed) == expected
        if authenticated:
            assert prior["packagesSha256"] == expected
        indexes.append({"suite": suite, "base": base, "inReleaseSha256": digest(release), "packagesSha256": expected,
                        "signer": SIGNER, "date": meta["Date"]})
        for row in map(fields, lzma.decompress(packed).decode().split("\n\n")):
            if row.get("Architecture") not in ("amd64", "all") or "Package" not in row:
                continue
            old = packages.get(row["Package"])
            if old is None or version_compare(row["Version"], old["Version"]) > 0:
                packages[row["Package"]] = dict(row, repository=base, suite=suite)

    selected = {}
    def include(name):
        if name in selected:
            return
        row = packages[name]
        selected[name] = row
        for expression in filter(None, (row.get("Pre-Depends", "") + "," + row.get("Depends", "")).split(",")):
            options = [requirement(option) for option in expression.split("|")]
            if any(satisfies((selected.get(n) or {}).get("Version", installed.get(n)), op, v) for n, op, v in options):
                continue
            eligible = [n for n, op, v in options if n in packages and satisfies(packages[n]["Version"], op, v)]
            assert eligible, "Unresolved dependency: " + expression
            include(eligible[0])

    # No Recommends/Suggests, Git, SSH, fuse, QEMU, npm or daemon packages.
    include("ca-certificates")
    # Explicit, reviewed remediation targets from original Ubuntu scan, not a
    # distribution upgrade. Preserve tool versions; align related OS binaries.
    remediation = json.loads(pathlib.Path("security/control-remediation-policy.json").read_bytes())
    for name in remediation["updatePackages"]:
        assert name in installed, "Do not add unrelated packages"
        assert version_compare(packages[name]["Version"], installed[name]) >= 0
        include(name)
    control_names = sorted(selected)
    include("iptables")
    package_dir = directory / "packages"
    package_dir.mkdir(exist_ok=True)
    locked = []
    for name in sorted(selected):
        row = selected[name]
        filename = row["Filename"]
        assert re.fullmatch(r"pool/[A-Za-z0-9_./+~:%-]+\.deb", filename) and ".." not in filename
        local_name = name + ".deb"
        data = download(row["repository"] + "/" + filename, package_dir / local_name, 32 * 1024 ** 2)
        assert len(data) == int(row["Size"]) and digest(data) == row["SHA256"]
        locked.append({"package": name, "version": row["Version"], "architecture": row["Architecture"],
                       "file": local_name, "sha256": row["SHA256"], "url": row["repository"] + "/" + filename,
                       "suite": row["suite"], "depends": row.get("Depends", ""), "preDepends": row.get("Pre-Depends", "")})
    lock = {"schemaVersion": 1, "status": "AUTHENTICATED", "rootfsSha256": ROOTFS_SHA,
            "repositories": indexes, "packages": locked,
            "profiles": {"control": control_names, "buildkit": sorted(selected)}}
    lock["removePackages"] = remediation["removePackages"]
    (directory / "packages.lock.json").write_text(json.dumps(lock, indent=2) + "\n")
    print(json.dumps({"packages": [{"package": p["package"], "version": p["version"]} for p in locked], "profiles": lock["profiles"]}))


if __name__ == "__main__":
    assert len(sys.argv) in (3, 4), "Expected isolated-directory gpg-path [approved-index-lock]"
    resolve(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) == 4 else None)
