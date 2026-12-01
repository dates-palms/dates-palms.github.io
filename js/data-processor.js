/**
 * Data Processor
 * Heuristic yield estimate used when a yield model fails to load.
 * (Weather processing for skin separation runs in the cloud function.)
 */
class DataProcessor {

    fallbackPrediction(params) {
        const { treeAge, protocolType, thinning } = params;
        let fruitletsPerTree;

        if (protocolType === 'general') {
            fruitletsPerTree = thinning.clusters * thinning.branches * thinning.fronds;
        } else {
            const avgBranches = (thinning.upper.branches + thinning.middle.branches + thinning.lower.branches) / 3;
            const avgFronds = (thinning.upper.fronds + thinning.middle.fronds + thinning.lower.fronds) / 3;
            fruitletsPerTree = thinning.clusters * avgBranches * avgFronds;
        }

        let estimatedYield = (fruitletsPerTree * 10) / 1000;
        if (treeAge < 5) estimatedYield *= 0.6;
        else if (treeAge > 20) estimatedYield *= 0.85;

        return Math.max(20, Math.min(200, estimatedYield));
    }
}

window.DataProcessor = DataProcessor;
