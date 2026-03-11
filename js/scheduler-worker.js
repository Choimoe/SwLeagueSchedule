/**
 * 赛程并行优化 Worker
 * 将优化迭代分摊到多个线程执行
 */

importScripts('scheduler.js');

self.onmessage = ({ data }) => {
    const { teamCount, roundCount, matchPerRound, iterations, progressStep = 10 } = data;

    try {
        if (!Number.isInteger(iterations) || iterations < 1) {
            throw new Error('优化次数必须大于 0。');
        }

        let bestResult = null;
        let bestStats = null;

        for (let iter = 0; iter < iterations; iter++) {
            const generator = new self.ScheduleGenerator(teamCount, roundCount, matchPerRound);
            const result = generator.generate();

            if (self.isScheduleStatsBetter(result.stats, bestStats)) {
                bestResult = result;
                bestStats = result.stats;
            }

            const current = iter + 1;
            if (current === iterations || current % progressStep === 0) {
                self.postMessage({
                    type: 'progress',
                    completed: current,
                    total: iterations
                });
            }
        }

        self.postMessage({
            type: 'done',
            result: {
                ...bestResult,
                iterations,
                optimizationInfo: {
                    maxEncounter: bestStats.maxEncounter,
                    encounterVariance: bestStats.encounterVariance
                }
            }
        });
    } catch (error) {
        self.postMessage({
            type: 'error',
            message: error instanceof Error ? error.message : String(error)
        });
    }
};
