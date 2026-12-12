"""Deduplicate local Trivy reports by advisory/component/version, preserving raw evidence.

Usage: python -B scripts/ci/consolidate-findings.py output.json image=report.json ...
No severity suppression, applicability inference, network or scanner execution.
"""
import collections
import hashlib
import json
import pathlib
import sys


def consolidate(reports):
    grouped, sources = {}, []
    for image, file in reports:
        data = pathlib.Path(file).read_bytes()
        report = json.loads(data)
        sources.append({"image": image, "reportSha256": hashlib.sha256(data).hexdigest(),
                        "configDigest": report["Metadata"].get("ImageID")})
        for target in report.get("Results", []):
            for finding in target.get("Vulnerabilities", []):
                key = (finding["VulnerabilityID"], finding["PkgName"], finding["InstalledVersion"])
                row = grouped.setdefault(key, {"advisory": key[0], "component": key[1], "version": key[2],
                                               "severities": [], "fixedVersions": [], "occurrences": [], "references": []})
                for name, value in [("severities", finding["Severity"]), ("fixedVersions", finding.get("FixedVersion", ""))]:
                    if value not in row[name]:
                        row[name].append(value)
                row["occurrences"].append({"image": image, "target": target["Target"]})
                row["references"] = sorted(set(row["references"] + finding.get("References", [])))
    rows = sorted(grouped.values(), key=lambda r: (r["advisory"], r["component"], r["version"]))
    return {"schemaVersion": 1, "sources": sources, "uniqueAdvisories": len({r["advisory"] for r in rows}),
            "uniqueAdvisoryComponentVersions": len(rows), "rawOccurrences": sum(len(r["occurrences"]) for r in rows),
            "severityGroups": dict(collections.Counter(s for r in rows for s in r["severities"])), "findings": rows}


if __name__ == "__main__":
    assert len(sys.argv) >= 4, "Expected output.json and image=report.json pairs"
    result = consolidate([arg.split("=", 1) for arg in sys.argv[2:]])
    pathlib.Path(sys.argv[1]).write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps({k: v for k, v in result.items() if k not in ("findings", "sources")}))
