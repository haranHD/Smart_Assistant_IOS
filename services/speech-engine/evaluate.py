"""Evaluate consented samples locally without printing transcripts."""
import csv
import os
import statistics
import unicodedata
from collections import defaultdict
from pathlib import Path

import httpx
from dotenv import load_dotenv


def distance(a, b):
    row = list(range(len(b)+1))
    for i, left in enumerate(a, 1):
        prev, row = row, [i]
        for j, right in enumerate(b, 1):
            row.append(min(row[-1]+1, prev[j]+1, prev[j-1]+(left != right)))
    return row[-1]


def normalize(value):
    return " ".join(unicodedata.normalize("NFC", value).casefold().split())


if __name__ == "__main__":
    load_dotenv()
    root = Path("samples").resolve()
    groups = defaultdict(list)
    url = "http://127.0.0.1:" + os.getenv("SPEECH_PORT", "8001") + "/transcribe"
    with (root/"references.csv").open(encoding="utf-8-sig") as stream:
        for row in csv.DictReader(stream):
            path = (root/row["file"]).resolve()
            if row["consent"] != "yes" or not path.is_relative_to(root):
                raise ValueError("Require consent and a local sample")
            with path.open("rb") as clip:
                result = httpx.post(url, headers={"X-Local-Only": "1"},
                                    files={"audio": clip}, data={"language": row["language"]},
                                    timeout=100, trust_env=False).raise_for_status().json()
            ref, hyp = normalize(row["reference"]), normalize(result["text"])
            groups[row["group"]].append((distance(ref.split(), hyp.split()), len(ref.split()),
                                         distance(ref, hyp), len(ref), result["audioDurationSeconds"],
                                         result["processingTimeMs"]))
    for group, records in groups.items():
        we, words, ce, chars, duration, latency = zip(*records)
        print(group, len(records), "WER", sum(we)/sum(words), "CER", sum(ce)/sum(chars),
              "audio seconds", sum(duration), "median ms", statistics.median(latency))
