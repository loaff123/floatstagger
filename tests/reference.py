"""Independent small-chart oracle. Run with python3 -B tests/reference.py."""
from collections import Counter
from copy import deepcopy
from itertools import combinations, pairwise
import json
from pathlib import Path
import random
import subprocess

SEED = 20631
RANDOM_CASES = 384


def chart(rows, limit, on=(), off=()):
    return dict(rows=rows, limit=limit, on=list(on), off=list(off))


FIXTURES = [
    chart(["AAAAAA", "AAAAAA"], 4),  # multiple optimum masks and worse two-catch masks
    chart(["ABBAAA", "AAABBA"], 4, off=range(4, 9)),  # blocked only across marker
    chart(["ABBAAA", "AAABBA"], 4, on=[7], off=[4, 5, 6, 8]),
    chart(["ABABAB"], 1),
    chart(["AAAAAA"], 4),
    chart(["BBBBBB"], 1, off=[5, 6]),
    chart(["AABBBB", "AABBAA"], 2, off=[1, 2, 3]),
    chart(["AAAAAA", "BBBBBB"], 6, on=[1, 2, 7, 8]),  # both near offsets and stacks
    chart(["ABBBAA", "ABAABA", "ABABBB"], 1, on=[1, 18], off=[6, 12]),
    chart(["BBBBBB", "AAAAAA"], 1, on=range(1, 13)),
    chart(["A" * 13], 12),
    chart(["B" * 12], 12, off=range(1, 13)),
    chart(["AAAAAAA", "AAAAAAA"], 12, off=range(2, 15)),
]


def random_charts():
    rng = random.Random(SEED)
    for _ in range(RANDOM_CASES):
        height = rng.choice([1, 2, 2, 2, 3])
        width = rng.randint(6, 20 // height)
        limit = rng.choice([1, 2, 3, 4, 5, rng.randint(1, 12)])
        flip = rng.choice([0, .12, .3, .5, .85])
        yarn = rng.choice("AB")
        stitches, on, off = [], [], []
        ban = rng.choice([0, .1, .25, .55, .9])
        for i in range(1, height * width + 1):
            if rng.random() < flip:
                yarn = "A" if yarn == "B" else "B"
            stitches.append(yarn)
            roll = rng.random()
            if roll < ban:
                off.append(i)
            elif roll > .9:
                on.append(i)
        rows = ["".join(stitches[i:i + width]) for i in range(0, len(stitches), width)]
        yield chart(rows, limit, on, off)


def worked(case):
    return [s for row in reversed(case["rows"]) for s in reversed(row)]


def longest(stitches, catches):
    # Every catch anchors both yarns. Each yarn also has its own knit stitches.
    gaps = []
    for yarn in "AB":
        anchors = [0] + [i for i, s in enumerate(stitches, 1) if s == yarn or i in catches]
        anchors.append(len(stitches) + 1)
        gaps.extend(b - a - 1 for a, b in pairwise(anchors))
    return max(gaps)


def metrics(case, catches):
    width = len(case["rows"][0])
    conflicts = [[a, b] for a, b in combinations(catches, 2) if abs(b - a - width) <= 1]
    stack = sum(b - a == width for a, b in conflicts)
    near = len(conflicts) - stack
    return dict(catches=catches, longest=longest(worked(case), catches),
                score=2 * stack + near, stack=stack, near=near, conflicts=conflicts)


def exhaustive(case):
    stitches = worked(case)
    free = sorted(set(range(1, len(stitches) + 1)) - set(case["on"]) - set(case["off"]))
    # Every single-colour window of length limit + 1 needs at least one catch.
    # Enumerate the full first feasible cardinality to count even equal-score masks.
    length = case["limit"] + 1
    windows = [set(range(i + 1, i + length + 1))
               for i in range(len(stitches) - length + 1)
               if len(set(stitches[i:i + length])) == 1]
    for count in range(len(free) + 1):
        scores = Counter()
        for extra in combinations(free, count):
            ids = [*case["on"], *extra]
            if not any(window.isdisjoint(ids) for window in windows):
                scores[metrics(case, sorted(ids))["score"]] += 1
        if scores:
            return count + len(case["on"]), min(scores), scores[min(scores)]
    return None


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def verify(case, result, expected):
    require(result["input"] == case, "input echo")
    if expected is None:
        require(result["status"] == "impossible" and result["reason"] == "blocked", "blocked")
        require(all(result[k] is None for k in ("plan", "greedy", "balanced", "ties")), "nulls")
        a, b = result["witness"]
        stitches = worked(case)
        require(1 <= a <= b <= len(stitches) and b - a + 1 > case["limit"]
                and set(range(a, b + 1)) <= set(case["off"])
                and len(set(stitches[a - 1:b])) == 1, "witness")
        return
    size, score, ties = expected
    require(result["status"] == "exact" and result["reason"] is None, "exact")
    require(result["ties"] == str(ties), "ties")
    for key in ("plan", "greedy", "balanced"):
        plan = result[key]
        ids = plan["catches"]
        require(all(type(i) is int and 1 <= i <= len(worked(case)) for i in ids)
                and ids == sorted(set(ids)), "IDs")
        require(set(case["on"]) <= set(ids) and not set(case["off"]).intersection(ids), "locks")
        actual = metrics(case, ids)
        require(actual["longest"] <= case["limit"], "float")
        require(len(ids) == size, "cardinality")
        require(actual["score"] == score if key == "plan" else actual["score"] >= score, "score")
        require(sorted(plan["conflicts"]) == actual["conflicts"], "conflicts")
        for field in ("longest", "stack", "near", "score"):
            require(type(plan[field]) is int and plan[field] == actual[field], field)


def negative_controls(results):
    mutations = [
        (0, "ties", "0", "ties"),
        (0, "status", "limited", "exact"),
        (0, "plan", metrics(FIXTURES[0], [3, 8]), "score"),
        (0, "plan", metrics(FIXTURES[0], [2, 6, 10]), "cardinality"),
        (0, "balanced", metrics(FIXTURES[0], [1, 12]), "float"),
        (0, "greedy", dict(results[0]["greedy"], longest=99), "longest"),
        (1, "witness", [3, 7], "witness"),
        (2, "plan", metrics(FIXTURES[2], [6]), "locks"),
        (7, "plan", dict(results[7]["plan"], conflicts=[]), "conflicts"),
    ]
    for index, field, bad, error in mutations:
        broken = deepcopy(results[index])
        broken[field] = bad
        case = FIXTURES[index]
        try:
            verify(case, broken, exhaustive(case))
        except AssertionError as exc:
            require(str(exc) == error, f"unexpected rejection: {exc}")
        else:
            raise AssertionError(f"accepted corrupted {field}")
    return len(mutations)


def main():
    cases = [*FIXTURES, *random_charts()]
    proc = subprocess.run(["node", "cli.mjs", "--batch"], cwd=Path(__file__).resolve().parents[1],
                          input=json.dumps(cases), text=True, stdout=subprocess.PIPE, check=True)
    results = json.loads(proc.stdout)
    require(len(results) == len(cases), "batch length")
    stats = Counter()
    for index, (case, result) in enumerate(zip(cases, results)):
        expected = exhaustive(case)
        try:
            verify(case, result, expected)
        except Exception as exc:
            raise AssertionError(f"case {index}: {case}, expected {expected}, got {result}") from exc
        stats[result["status"]] += 1
        if expected:
            stats["tied"] += expected[2] > 1
            for key in ("greedy", "balanced"):
                outcome = "wins" if expected[1] < result[key]["score"] else "draws"
                stats[f"vs_{key}_{outcome}"] += 1
    print(json.dumps(dict(seed=SEED, random=RANDOM_CASES, constructed=len(FIXTURES),
                          total=len(cases), rejected=negative_controls(results), **stats),
                     sort_keys=True))


if __name__ == "__main__":
    main()
