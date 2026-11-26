"""
Problem 1 — Spanning trees under two simultaneous link failures.

Seven sensor sites, twelve labelled links. A spanning tree uses six links,
reaches every site, and contains no cycle. Exactly two distinct links fail;
every surviving tree is counted and the cheapest remaining tree is recorded.

Method: enumerate all 12-choose-6 layouts, keep those that form a tree
(Union-Find: six successful joins, one component), then for each of the
66 outage pairs discard trees that contain either failed link.
"""

from itertools import combinations

EDGES = {
    "AB": 16, "AC": 12, "AD": 21, "BD": 17,
    "BE": 20, "CD": 28, "CF": 31, "DE": 18,
    "DF": 19, "DG": 23, "EG": 11, "FG": 27,
}

SITES = list("ABCDEFG")


class UnionFind:
    def __init__(self, nodes):
        self.parent = {n: n for n in nodes}
        self.components = len(nodes)

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        self.parent[rb] = ra
        self.components -= 1
        return True


def is_spanning_tree(labels):
    uf = UnionFind(SITES)
    for label in labels:
        if not uf.union(label[0], label[1]):
            return False
    return uf.components == 1


def enumerate_trees():
    trees = []
    for combo in combinations(EDGES, 6):
        if is_spanning_tree(combo):
            cost = sum(EDGES[e] for e in combo)
            trees.append((frozenset(combo), cost))
    return trees


def analyse_outages(trees):
    results = []
    for pair in combinations(EDGES, 2):
        failed = set(pair)
        surviving = [(edges, cost) for edges, cost in trees if edges.isdisjoint(failed)]
        count = len(surviving)
        min_cost = min((cost for _, cost in surviving), default=None)
        results.append((pair, count, min_cost))
    return results


def main():
    trees = enumerate_trees()
    intact_mst = min(cost for _, cost in trees)
    results = analyse_outages(trees)

    min_count = min(count for _, count, _ in results)
    fewest = [r for r in results if r[1] == min_count]
    max_cost = max(cost for _, _, cost in results)
    highest = [r for r in results if r[2] == max_cost]

    print(f"Intact trees: {len(trees)} | outage pairs: {len(results)}")
    pair, count, cost = fewest[0]
    print(f"Fewest trees: {pair} {count} | min cost: {cost}")
    pair, count, cost = highest[0]
    print(f"Highest cost: {pair} {cost} | trees: {count}")
    print(f"Intact MST cost: {intact_mst}")
    print(f"Tied pairs at minimum count: {len(fewest)}")
    print("All minimizing pairs:")
    for pair, count, cost in fewest:
        print(f"  {pair[0]}, {pair[1]}  trees={count}  cheapest={cost}")
    print("Maximum-cost pair(s):")
    for pair, count, cost in highest:
        print(f"  {pair[0]}, {pair[1]}  trees={count}  cheapest={cost}  increase={cost - intact_mst}")


if __name__ == "__main__":
    main()
