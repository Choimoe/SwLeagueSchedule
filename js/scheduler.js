/**
 * 四人局团队赛程生成器
 * 基于贪心启发式算法，自动平衡出场次数并最小化队伍重复相遇率
 */

/**
 * 比较两个赛程统计结果的优先级
 * @param {Object} current - 当前统计信息
 * @param {Object|null} best - 当前最优统计信息
 * @returns {boolean} 当前结果是否更优
 */
function isScheduleStatsBetter(current, best) {
    if (!best) {
        return true;
    }

    if (current.maxEncounter < best.maxEncounter) {
        return true;
    }
    if (current.maxEncounter > best.maxEncounter) {
        return false;
    }

    if (current.encounterVariance < best.encounterVariance) {
        return true;
    }
    if (current.encounterVariance > best.encounterVariance) {
        return false;
    }

    if (current.minEncounter > best.minEncounter) {
        return true;
    }
    if (current.minEncounter < best.minEncounter) {
        return false;
    }

    return current.maxGames < best.maxGames;
}

class ScheduleGenerator {
    /**
     * 构造函数
     * @param {number} teamCount - 总队伍数 (N)
     * @param {number} roundCount - 比赛轮数 (M)
     * @param {number} matchPerRound - 每轮开局数 (K)
     */
    constructor(teamCount, roundCount, matchPerRound) {
        this.teamCount = teamCount;
        this.roundCount = roundCount;
        this.matchPerRound = matchPerRound;
        
        this.validateConfig();
        this.initializeDataStructures();
    }

    /**
     * 验证配置参数
     * @throws {Error} 当配置不合法时抛出错误
     */
    validateConfig() {
        if (this.teamCount < 4) {
            throw new Error("错误：总队伍数 (N) 至少为 4！");
        }
        if (4 * this.matchPerRound > this.teamCount) {
            throw new Error(`错误：每轮需要的队伍数 (4 × K = ${4 * this.matchPerRound}) 必须小于等于总队伍数 (N = ${this.teamCount})！`);
        }
        
        // 检查出场次数是否能整除
        const totalAppearances = this.roundCount * this.matchPerRound * 4;
        if (totalAppearances % this.teamCount !== 0) {
            throw new Error(`错误：总出场次数 (${totalAppearances}) 必须能被总队伍数 (${this.teamCount}) 整除才能保证出场完全均衡！`);
        }
    }

    /**
     * 初始化数据结构
     */
    initializeDataStructures() {
        // encounters[i][j] 记录队伍 i 和队伍 j 的相遇次数
        this.encounters = Array.from(
            { length: this.teamCount },
            () => Array(this.teamCount).fill(0)
        );
        // gamesPlayed[i] 记录队伍 i 的总上场次数
        this.gamesPlayed = Array(this.teamCount).fill(0);
        // 赛程数组
        this.schedule = [];
    }

    /**
     * 原地打乱数组
     * @param {Array} array - 待打乱数组
     * @returns {Array} 打乱后的原数组
     */
    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    /**
     * 生成赛程
     * @returns {Object} 包含schedule、encounters、gamesPlayed的对象和质量指标
     */
    generate() {
        // 计算每支队伍应该出场的次数
        const targetAppearances = (this.roundCount * this.matchPerRound * 4) / this.teamCount;
        
        for (let round = 0; round < this.roundCount; round++) {
            const roundMatches = this.generateRound(targetAppearances);
            this.schedule.push(roundMatches);
        }

            const quality = this.calculateQuality();
            return {
                schedule: this.schedule,
                encounters: this.encounters,
                gamesPlayed: this.gamesPlayed,
                quality: quality,
                stats: this.getDetailedStats(quality)
            };
        }

        /**
         * 多次生成赛程并返回最优解
         * @param {number} iterations - 计算次数
         * @param {Function} progressCallback - 进度回调函数(currentIter, totalIter)
         * @returns {Object} 最优赛程结果
         */
        generateOptimal(iterations = 100, progressCallback = null) {
            let bestResult = null;
            let bestScore = {
                maxEncounter: Infinity,
                encounterVariance: Infinity
            };

            for (let iter = 0; iter < iterations; iter++) {
                // 重置状态
                this.initializeDataStructures();
            
                // 生成新的赛程
                const result = this.generate();
            
                // 比较质量：先比较maxEncounter（越小越好），再比较encounterVariance（越小越好）
                const isCurrentBetter = this.compareQuality(result.stats, bestScore);
            
                if (isCurrentBetter) {
                    bestResult = result;
                    bestScore = {
                        maxEncounter: result.stats.maxEncounter,
                        encounterVariance: result.stats.encounterVariance
                    };
                }

                // 调用进度回调
                if (progressCallback) {
                    progressCallback(iter + 1, iterations);
                }
            }

            // 添加迭代信息
            bestResult.iterations = iterations;
            bestResult.optimizationInfo = {
                maxEncounter: bestScore.maxEncounter,
                encounterVariance: bestScore.encounterVariance
            };

            return bestResult;
        }

        /**
         * 比较两个解的质量
         * @param {Object} current - 当前解的统计信息
         * @param {Object} best - 最佳解的统计信息
         * @returns {boolean} 当前解是否更优
         */
        compareQuality(current, best) {
            return isScheduleStatsBetter(current, best);
        }

        /**
         * 获取详细的统计信息
         * @private
         * @param {number} maxEncounter - 相遇碰撞度最大值
         * @returns {Object} 统计信息
         */
        getDetailedStats(maxEncounter) {
            let minEncounter = Infinity;
            let encounterSum = 0;
            let encounterSquareSum = 0;
            let pairCount = 0;

            for (let i = 0; i < this.teamCount; i++) {
                for (let j = i + 1; j < this.teamCount; j++) {
                    const encounterCount = this.encounters[i][j];
                    if (encounterCount < minEncounter) {
                        minEncounter = encounterCount;
                    }
                    encounterSum += encounterCount;
                    encounterSquareSum += encounterCount * encounterCount;
                    pairCount++;
                }
            }

            const encounterMean = pairCount > 0 ? encounterSum / pairCount : 0;
            const encounterVariance = pairCount > 0
                ? encounterSquareSum / pairCount - encounterMean * encounterMean
                : 0;
        
            return {
                maxGames: Math.max(...this.gamesPlayed),
                minGames: Math.min(...this.gamesPlayed),
                maxEncounter,
                minEncounter,
                encounterVariance
            };
    }

    /**
     * 生成一轮的所有比赛
     * 严格保证出场次数完全相等
     * @param {number} targetAppearances - 每支队伍的目标出场次数
     * @returns {Array<Array<number>>} 这一轮的所有小局队伍编号
     */
    generateRound(targetAppearances) {
        const teamsPerRound = 4 * this.matchPerRound;
        
        // 计算每支队伍的剩余出场次数
        const teamsWithRemaining = [];
        for (let i = 0; i < this.teamCount; i++) {
            const remaining = targetAppearances - this.gamesPlayed[i];
            teamsWithRemaining.push({ team: i, remaining });
        }

        // 先随机打乱，再按剩余出场次数排序，使相同剩余次数的队伍随机选取
        this.shuffleArray(teamsWithRemaining);
        
        // 按剩余出场次数降序排序（需要出场最多的队伍优先）
        teamsWithRemaining.sort((a, b) => b.remaining - a.remaining);
        
        // 选择前 teamsPerRound 支队伍
        const selectedTeams = teamsWithRemaining.slice(0, teamsPerRound).map(t => t.team);
        
        // 验证选出的队伍数恰好等于所需
        if (selectedTeams.length !== teamsPerRound) {
            throw new Error(
                `错误：无法选出${teamsPerRound}支队伍。` +
                `这可能是由于参数配置导致无法保证完全均衡。`
            );
        }
        
        // 验证这些队伍都需要出场（剩余次数 > 0）
        for (const teamId of selectedTeams) {
            if (this.gamesPlayed[teamId] >= targetAppearances) {
                throw new Error(
                    `错误：队伍${teamId}已达到目标出场次数，` +
                    `但仍被选中。这表示参数配置存在问题。`
                );
            }
        }
        
        // 打乱队伍顺序以增加随机性
        let selectedPool = this.shuffleArray([...selectedTeams]);
        let roundMatches = [];

        // 将这 teamsPerRound 支队伍分配到 K 个小局中
        for (let i = 0; i < this.matchPerRound; i++) {
            const match = this.generateMatch(selectedPool);
            roundMatches.push(match);
            
            // 更新这些队伍的出场数据和相遇矩阵
            this.updateMatchStatistics(match);
        }

        return roundMatches;
    }

    /**
     * 生成单个小局（4队）
     * @param {Array<number>} selectedPool - 可选的队伍池（会被修改）
     * @returns {Array<number>} 这个小局的4支队伍编号
     */
    generateMatch(selectedPool) {
        let currentMatch = [];
        
        // 随便挑一个队伍作为局长
        currentMatch.push(selectedPool.shift());

        // 为这个局长寻找 3 个"最不熟"的对手
        for (let j = 0; j < 3; j++) {
            const bestIdx = this.findBestCandidate(currentMatch, selectedPool);
            currentMatch.push(selectedPool.splice(bestIdx, 1)[0]);
        }

        return currentMatch;
    }

    /**
     * 在候选池中找到最优候选队伍
     * @param {Array<number>} currentMatch - 当前小局已有的队伍
     * @param {Array<number>} candidatePool - 候选队伍池
     * @returns {number} 候选队伍在池中的索引
     */
    findBestCandidate(currentMatch, candidatePool) {
        let minPenalty = Infinity;
        let bestIndices = [];

        // 遍历候选池，计算惩罚值
        for (let k = 0; k < candidatePool.length; k++) {
            const candidate = candidatePool[k];
            let penalty = 0;
            
            // 惩罚值 = 候选人与当前局内已有队伍的历史相遇次数之和
            for (let member of currentMatch) {
                penalty += this.encounters[candidate][member];
            }

            if (penalty < minPenalty) {
                minPenalty = penalty;
                bestIndices = [k];
            } else if (penalty === minPenalty) {
                bestIndices.push(k);
            }
        }

        if (bestIndices.length === 0) {
            return -1;
        }

        const randomIndex = Math.floor(Math.random() * bestIndices.length);
        return bestIndices[randomIndex];
    }

    /**
     * 计算解的质量指标（相遇碰撞度最大值）
     * 最大值越小，解越好
     * @private
     * @returns {number} 相遇碰撞度最大值
     */
    calculateQuality() {
        let maxEncounter = 0;
        for (let i = 0; i < this.teamCount; i++) {
            for (let j = i + 1; j < this.teamCount; j++) {
                if (this.encounters[i][j] > maxEncounter) {
                    maxEncounter = this.encounters[i][j];
                }
            }
        }
        return maxEncounter;
    }

    /**
     * 更新比赛统计信息
     * @param {Array<number>} match - 这个小局的队伍编号
     */
    updateMatchStatistics(match) {
        for (let a = 0; a < match.length; a++) {
            const teamA = match[a];
            this.gamesPlayed[teamA]++;
            
            for (let b = a + 1; b < match.length; b++) {
                const teamB = match[b];
                this.encounters[teamA][teamB]++;
                this.encounters[teamB][teamA]++;
            }
        }
    }
}

/**
 * 计算赛程的统计指标
 * @param {Array<number>} gamesPlayed - 每支队伍的出场次数
 * @param {Array<Array<number>>} encounters - 相遇矩阵
 * @param {number} teamCount - 总队伍数
 * @returns {Object} 统计信息
 */
function calculateStatistics(gamesPlayed, encounters, teamCount) {
    const maxGames = Math.max(...gamesPlayed);
    const minGames = Math.min(...gamesPlayed);
    const gamesDifference = maxGames - minGames;
    
    let maxEncounter = 0;
    let minEncounter = Infinity;
    
    for (let i = 0; i < teamCount; i++) {
        for (let j = i + 1; j < teamCount; j++) {
            if (encounters[i][j] > maxEncounter) maxEncounter = encounters[i][j];
            if (encounters[i][j] < minEncounter) minEncounter = encounters[i][j];
        }
    }

    return {
        maxGames,
        minGames,
        gamesDifference,
        maxEncounter,
        minEncounter,
        quality: maxEncounter  // 解的质量指标：相遇最大值
    };
}

if (typeof self !== 'undefined') {
    self.ScheduleGenerator = ScheduleGenerator;
    self.isScheduleStatsBetter = isScheduleStatsBetter;
}
