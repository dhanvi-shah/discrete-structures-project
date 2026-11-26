import { enumerateTrees, analyseOutages } from "../js/network-core.js";
import { countOpen, countRepeating, closedFormEven, rowPatterns } from "../js/walls-core.js";

const trees = enumerateTrees();
const intactMst = Math.min(...trees.map((t) => t.cost));
const results = analyseOutages(trees);
const minCount = Math.min(...results.map((r) => r.count));
const fewest = results.filter((r) => r.count === minCount);
const maxCost = Math.max(...results.map((r) => r.minCost));
const highest = results.filter((r) => r.minCost === maxCost);

console.log("Intact trees:", trees.length, "| outage pairs:", results.length);
console.log("Fewest:", fewest[0].pair, fewest[0].count, "min cost", fewest[0].minCost, "ties", fewest.length);
console.log("Highest cost:", highest[0].pair, highest[0].minCost, "trees", highest[0].count);
console.log("Intact MST:", intactMst);
console.log("Open 9x3:", countOpen(9, 3));
console.log("Patterns w12:", rowPatterns(12).length);
for (const h of [2, 4, 6, 99, 100]) {
  console.log(`Repeating 12x${h}:`, countRepeating(12, h).toString());
}
console.log("Closed form 100:", closedFormEven(100).toString());
console.log("Match:", closedFormEven(100) === countRepeating(12, 100));
