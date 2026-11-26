"""
Problem 2 — Recurrence for repeating brick walls.

A panel of width 12 is built from horizontal 2- and 3-bricks. Adjacent rows
must have disjoint internal joints. The panel repeats vertically, so the last
row must also fit the first.

State: f_h(j) = number of height-h panels that start at a fixed first row s
and currently end at row j, before the closing seam is tested.
Initial: f_1(s) = 1, and f_1(j) = 0 for j != s.
Step:    f_{h+1}(j) = sum of f_h(i) over neighbours i of j.
Close:   at height h, keep only those j that are neighbours of s.
Repeat for every choice of s. Each labelled panel is counted once.
"""

from functools import lru_cache


def row_patterns(width):
    found = []

    def rec(pos, bricks):
        if pos == width:
            found.append(tuple(bricks))
            return
        for brick in (2, 3):
            if pos + brick <= width:
                rec(pos + brick, bricks + [brick])

    rec(0, [])
    return found


def joints(bricks):
    marks, x = set(), 0
    for brick in bricks[:-1]:
        x += brick
        marks.add(x)
    return frozenset(marks)


def brick_code(bricks):
    return "".join(str(b) for b in bricks)


def neighbours(joint_sets):
    n = len(joint_sets)
    adj = [[] for _ in range(n)]
    for i in range(n):
        for j in range(n):
            if joint_sets[i].isdisjoint(joint_sets[j]):
                adj[i].append(j)
    return adj


def count_open(width, height):
    """Crack-free walls that need not repeat (Project Euler 215 check)."""
    pats = row_patterns(width)
    adj = neighbours([joints(p) for p in pats])
    f = [1] * len(pats)
    for _ in range(height - 1):
        nxt = [0] * len(pats)
        for i, ways in enumerate(f):
            if ways:
                for j in adj[i]:
                    nxt[j] += ways
        f = nxt
    return sum(f)


def count_repeating(width, height):
    pats = row_patterns(width)
    adj = neighbours([joints(p) for p in pats])
    n = len(pats)
    total = 0
    for s in range(n):
        f = [0] * n
        f[s] = 1
        for _ in range(height - 1):
            nxt = [0] * n
            for i, ways in enumerate(f):
                if ways:
                    for j in adj[i]:
                        nxt[j] += ways
            f = nxt
        total += sum(f[j] for j in adj[s])
    return total


@lru_cache(None)
def path_trace(k):
    """Diagonal sum S_k of the two-step path matrix B^k. S_k = 5 S_{k-1} - 6 S_{k-2} + S_{k-3}."""
    if k == 0:
        return 3
    if k == 1:
        return 5
    if k == 2:
        return 13
    return 5 * path_trace(k - 1) - 6 * path_trace(k - 2) + path_trace(k - 3)


def closed_form_even(height):
    """Independent even-height formula: 2(1 + 3^k + S_k) for h = 2k, k >= 1."""
    if height % 2:
        return 0
    k = height // 2
    return 2 * (1 + 3**k + path_trace(k))


def main():
    print(f"Open wall, 9 x 3: {count_open(9, 3)}")
    for h in (2, 4, 6, 99, 100):
        print(f"Repeating, 12 x {h} = {count_repeating(12, h)}")
    even = closed_form_even(100)
    dp = count_repeating(12, 100)
    print(f"Closed form h=100: {even}")
    print(f"DP matches closed form: {even == dp}")


if __name__ == "__main__":
    main()
