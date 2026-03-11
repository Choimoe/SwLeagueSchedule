/**
 * 四人局团队赛程编排器 - 应用入口
 * 处理用户交互和应用逻辑
 */

class ScheduleApp {
    /**
     * 构造函数
     */
    constructor() {
        this.teamCountInput = document.getElementById('teamCount');
        this.roundCountInput = document.getElementById('roundCount');
        this.matchPerRoundInput = document.getElementById('matchPerRound');
        this.iterationsInput = document.getElementById('iterations');
        this.teamNamesInput = document.getElementById('teamNames');
        this.generateBtn = document.getElementById('generateBtn');
        this.randomizeBtn = document.getElementById('randomizeBtn');
        this.exportCsvBtn = document.getElementById('exportCsvBtn');
        this.inputHint = document.getElementById('inputHint');
        
        // Advanced options
        this.advancedToggle = document.getElementById('advancedToggle');
        this.advancedPanel = document.getElementById('advancedPanel');

        this.renderer = new ScheduleRenderer(
            'resultArea',
            'statsArea',
            'scheduleHead',
            'scheduleBody',
            'progressArea'
        );

        this.isGenerating = false;
        this.currentResult = null;
        this.currentConfig = null;
        this.activeWorkers = [];

        this.initializeEventListeners();
        this.updateInputState();
    }

    /**
     * 初始化事件监听器
     */
    initializeEventListeners() {
        if (this.generateBtn) {
            this.generateBtn.addEventListener('click', () => this.generateSchedule());
        }
        if (this.randomizeBtn) {
            this.randomizeBtn.addEventListener('click', () => this.randomizeCurrentSchedule());
        }
        if (this.exportCsvBtn) {
            this.exportCsvBtn.addEventListener('click', () => this.exportCurrentTableToCsv());
        }
        
        // Advanced options toggle
        if (this.advancedToggle && this.advancedPanel) {
            this.advancedToggle.addEventListener('click', () => {
                this.advancedPanel.classList.toggle('collapsed');
            });
        }

        // 支持 Enter 键生成赛程
        [this.teamCountInput, this.roundCountInput, this.matchPerRoundInput, this.iterationsInput].forEach(input => {
            input?.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.generateSchedule();
                }
            });
            input?.addEventListener('input', () => this.updateInputState());
            input?.addEventListener('blur', () => {
                this.normalizeInputValue(input);
                this.updateInputState();
            });
        });

        this.teamNamesInput?.addEventListener('input', () => this.updateInputState());
        this.teamNamesInput?.addEventListener('blur', () => {
            const names = this.parseTeamNames(this.teamNamesInput.value);
            if (names.length > 0) {
                this.teamCountInput.value = String(names.length);
            }
            this.updateInputState();
        });
    }

    normalizeInputValue(input) {
        if (!input) {
            return;
        }

        const min = Number(input.min);
        const max = Number(input.max);
        let value = Number(input.value);

        if (!Number.isFinite(value)) {
            value = Number(input.defaultValue || min || 0);
        }
        if (Number.isFinite(min)) {
            value = Math.max(min, value);
        }
        if (Number.isFinite(max)) {
            value = Math.min(max, value);
        }

        input.value = String(Math.trunc(value));
    }

    getValidatedParams() {
        const N = Number(this.teamCountInput?.value);
        const M = Number(this.roundCountInput?.value);
        const K = Number(this.matchPerRoundInput?.value);
        const iterations = Number(this.iterationsInput?.value);

        if (!Number.isInteger(N) || !Number.isInteger(M) || !Number.isInteger(K) || !Number.isInteger(iterations)) {
            return { ok: false, message: '请填写整数参数。' };
        }
        if (N < 4 || N > 32) {
            return { ok: false, message: '总队伍数范围应为 4 ~ 32。' };
        }
        if (M < 1 || M > 640) {
            return { ok: false, message: '比赛轮数范围应为 1 ~ 640。' };
        }
        if (K < 1 || K > 8) {
            return { ok: false, message: '每轮开局数范围应为 1 ~ 8。' };
        }
        if (4 * K > N) {
            return { ok: false, message: '需满足 4 × K ≤ N。' };
        }
        if (iterations < 1 || iterations > 1000000) {
            return { ok: false, message: '优化次数范围应为 1 ~ 1000000。' };
        }

        return { ok: true, values: { N, M, K, iterations } };
    }

    updateInputState() {
        const validation = this.getValidatedParams();

        if (this.isGenerating) {
            this.generateBtn.disabled = true;
            if (this.randomizeBtn) this.randomizeBtn.disabled = true;
            if (this.exportCsvBtn) this.exportCsvBtn.disabled = true;
            this.generateBtn.textContent = '计算中...';
            this.setHint('正在计算，请稍候...', 'success');
            return;
        }

        if (!validation.ok) {
            this.generateBtn.disabled = true;
            if (this.randomizeBtn) this.randomizeBtn.disabled = !this.currentResult;
            if (this.exportCsvBtn) this.exportCsvBtn.disabled = !this.currentResult;
            this.generateBtn.textContent = '生成赛程';
            this.setHint(validation.message, 'error');
            return;
        }

        this.generateBtn.disabled = false;
        if (this.randomizeBtn) this.randomizeBtn.disabled = !this.currentResult;
        if (this.exportCsvBtn) this.exportCsvBtn.disabled = !this.currentResult;
        this.generateBtn.textContent = '生成赛程';
        this.setHint('参数有效，可开始生成。', 'success');
    }

    setHint(message, type) {
        if (!this.inputHint) {
            return;
        }
        this.inputHint.textContent = message;
        this.inputHint.classList.remove('error', 'success');
        if (type) {
            this.inputHint.classList.add(type);
        }
    }

    /**
     * 生成赛程
     */
    async generateSchedule() {
        if (this.isGenerating) {
            alert("正在计算中，请稍候...");
            return;
        }

        try {
            const parsedTeamNames = this.parseTeamNames(this.teamNamesInput?.value || '');
            if (parsedTeamNames.length > 0) {
                this.teamCountInput.value = String(parsedTeamNames.length);
            }

            const validation = this.getValidatedParams();
            if (!validation.ok) {
                this.setHint(validation.message, 'error');
                return;
            }

            const { N, M, K, iterations } = validation.values;

            this.isGenerating = true;
            this.updateInputState();

            // 使用 setTimeout 让UI先响应
            setTimeout(async () => {
                try {
                    const result = await this.generateScheduleResult(N, M, K, iterations);

                    this.renderer.render(
                        result.schedule,
                        result.encounters,
                        result.gamesPlayed,
                        N,
                        M,
                        K,
                        result,
                        parsedTeamNames
                    );
                    this.currentResult = result;
                    this.currentConfig = { N, M, K, teamNames: parsedTeamNames };
                } catch (error) {
                    alert(`错误：${error.message}`);
                } finally {
                    this.isGenerating = false;
                    this.updateInputState();
                }
            }, 0);
        } catch (error) {
            this.terminateWorkers();
            alert(`错误：${error.message}`);
            this.isGenerating = false;
            this.updateInputState();
        }
    }

    async generateScheduleResult(N, M, K, iterations) {
        if (iterations <= 1) {
            const generator = new ScheduleGenerator(N, M, K);
            return generator.generate();
        }

        if (!this.supportsWorkers()) {
            const generator = new ScheduleGenerator(N, M, K);
            return generator.generateOptimal(iterations, (current, total) => {
                this.renderer.renderProgress(current, total);
            });
        }

        return this.generateScheduleWithWorkers(N, M, K, iterations);
    }

    supportsWorkers() {
        return typeof Worker !== 'undefined';
    }

    getWorkerCount(iterations) {
        const concurrency = Number(navigator.hardwareConcurrency) || 4;
        return Math.max(1, Math.min(concurrency, iterations));
    }

    splitIterations(iterations, workerCount) {
        const base = Math.floor(iterations / workerCount);
        const remainder = iterations % workerCount;

        return Array.from({ length: workerCount }, (_, index) => base + (index < remainder ? 1 : 0))
            .filter(count => count > 0);
    }

    generateScheduleWithWorkers(N, M, K, iterations) {
        return new Promise((resolve, reject) => {
            const iterationChunks = this.splitIterations(iterations, this.getWorkerCount(iterations));
            const progressMap = new Array(iterationChunks.length).fill(0);
            let finishedWorkers = 0;
            let bestResult = null;
            let bestStats = null;
            let settled = false;

            this.terminateWorkers();
            this.activeWorkers = [];

            const finalize = (callback) => {
                if (settled) {
                    return;
                }
                settled = true;
                this.terminateWorkers();
                callback();
            };

            const updateProgress = () => {
                const completed = progressMap.reduce((sum, value) => sum + value, 0);
                this.renderer.renderProgress(completed, iterations);
            };

            iterationChunks.forEach((workerIterations, workerIndex) => {
                const worker = new Worker('js/scheduler-worker.js');
                this.activeWorkers.push(worker);

                worker.onmessage = ({ data }) => {
                    if (settled) {
                        return;
                    }

                    if (data.type === 'progress') {
                        progressMap[workerIndex] = data.completed;
                        updateProgress();
                        return;
                    }

                    if (data.type === 'error') {
                        finalize(() => reject(new Error(data.message || '并行计算失败。')));
                        return;
                    }

                    if (data.type === 'done') {
                        progressMap[workerIndex] = workerIterations;
                        updateProgress();

                        const workerResult = data.result;
                        if (isScheduleStatsBetter(workerResult.stats, bestStats)) {
                            bestResult = workerResult;
                            bestStats = workerResult.stats;
                        }

                        finishedWorkers += 1;
                        if (finishedWorkers === iterationChunks.length) {
                            finalize(() => resolve({
                                ...bestResult,
                                iterations,
                                workerCount: iterationChunks.length,
                                optimizationInfo: {
                                    maxEncounter: bestStats.maxEncounter,
                                    encounterVariance: bestStats.encounterVariance
                                }
                            }));
                        }
                    }
                };

                worker.onerror = (event) => {
                    finalize(() => reject(new Error(event.message || 'Worker 执行失败。')));
                };

                worker.postMessage({
                    teamCount: N,
                    roundCount: M,
                    matchPerRound: K,
                    iterations: workerIterations,
                    progressStep: Math.max(1, Math.floor(workerIterations / 20))
                });
            });
        });
    }

    terminateWorkers() {
        this.activeWorkers.forEach(worker => worker.terminate());
        this.activeWorkers = [];
    }

    randomizeCurrentSchedule() {
        if (!this.currentResult || !Array.isArray(this.currentResult.schedule)) {
            alert('请先生成赛程。');
            return;
        }

        const randomizedSchedule = this.shuffleArray(
            this.currentResult.schedule.map(round => this.normalizeRound(round))
        );

        this.currentResult = {
            ...this.currentResult,
            schedule: randomizedSchedule
        };

        this.renderer.render(
            this.currentResult.schedule,
            this.currentResult.encounters,
            this.currentResult.gamesPlayed,
            this.currentConfig.N,
            this.currentConfig.M,
            this.currentConfig.K,
            this.currentResult,
            this.currentConfig.teamNames || []
        );
    }

    normalizeRound(round) {
        const normalizedMatches = round.map(match => [...match].sort((a, b) => a - b));
        normalizedMatches.sort((a, b) => a[0] - b[0]);
        return normalizedMatches;
    }

    exportCurrentTableToCsv() {
        if (!this.currentResult || !Array.isArray(this.currentResult.schedule)) {
            alert('请先生成赛程。');
            return;
        }

        const { K, N, M } = this.currentConfig;
        const headers = ['轮次'];
        for (let i = 1; i <= K; i++) {
            headers.push(`第${i}局_1`, `第${i}局_2`, `第${i}局_3`, `第${i}局_4`);
        }

        const rows = [headers];
        this.currentResult.schedule.forEach((round, roundIndex) => {
            const row = [`第${roundIndex + 1}轮`];
            round.forEach(match => {
                const displayMatch = match.map(team => this.getTeamDisplayName(team, this.currentConfig.teamNames || []));
                row.push(displayMatch[0], displayMatch[1], displayMatch[2], displayMatch[3]);
            });
            rows.push(row);
        });

        const csv = rows
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `schedule_N${N}_M${M}_K${K}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    shuffleArray(array) {
        const copied = [...array];
        for (let i = copied.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copied[i], copied[j]] = [copied[j], copied[i]];
        }
        return copied;
    }

    parseTeamNames(rawText) {
        if (!rawText || !rawText.trim()) {
            return [];
        }

        const parts = rawText
            .split(/[\n,，、|｜]+/)
            .map(item => item.trim())
            .filter(Boolean);

        const unique = [];
        const seen = new Set();
        for (const name of parts) {
            if (!seen.has(name)) {
                seen.add(name);
                unique.push(name);
            }
        }
        return unique;
    }

    getTeamDisplayName(teamIndex, teamNames) {
        if (Array.isArray(teamNames) && teamNames[teamIndex]) {
            return teamNames[teamIndex];
        }
        return String(teamIndex + 1);
    }
}

/**
 * 全局应用实例
 */
let app;

/**
 * 页面加载完成后初始化应用
 */
document.addEventListener('DOMContentLoaded', () => {
    app = new ScheduleApp();
});
