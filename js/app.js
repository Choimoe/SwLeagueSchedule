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
        this.generateBtn = document.getElementById('generateBtn');
        this.randomizeBtn = document.getElementById('randomizeBtn');
        this.exportCsvBtn = document.getElementById('exportCsvBtn');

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

        this.initializeEventListeners();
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

        // 支持 Enter 键生成赛程
        [this.teamCountInput, this.roundCountInput, this.matchPerRoundInput, this.iterationsInput].forEach(input => {
            input?.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.generateSchedule();
                }
            });
        });
    }

    /**
     * 生成赛程
     */
    generateSchedule() {
        if (this.isGenerating) {
            alert("正在计算中，请稍候...");
            return;
        }

        try {
            const N = parseInt(this.teamCountInput.value || 10);
            const M = parseInt(this.roundCountInput.value || 60);
            const K = parseInt(this.matchPerRoundInput.value || 2);
            const iterations = parseInt(this.iterationsInput?.value || 1);

            this.isGenerating = true;
            this.generateBtn.disabled = true;
            this.generateBtn.textContent = "计算中...";

            // 使用 setTimeout 让UI先响应
            setTimeout(() => {
                try {
                    const generator = new ScheduleGenerator(N, M, K);

                    let result;
                    if (iterations > 1) {
                        result = generator.generateOptimal(iterations, (current, total) => {
                            this.renderer.renderProgress(current, total);
                        });
                    } else {
                        result = generator.generate();
                    }

                    this.renderer.render(
                        result.schedule,
                        result.encounters,
                        result.gamesPlayed,
                        N,
                        M,
                        K,
                        result
                    );
                    this.currentResult = result;
                    this.currentConfig = { N, M, K };
                } catch (error) {
                    alert(`错误：${error.message}`);
                } finally {
                    this.isGenerating = false;
                    this.generateBtn.disabled = false;
                    this.generateBtn.textContent = "生成";
                }
            }, 0);
        } catch (error) {
            alert(`错误：${error.message}`);
            this.isGenerating = false;
            this.generateBtn.disabled = false;
            this.generateBtn.textContent = "生成";
        }
    }

    randomizeCurrentSchedule() {
        if (!this.currentResult || !Array.isArray(this.currentResult.schedule)) {
            alert("请先生成赛程。");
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
            this.currentResult
        );
    }

    normalizeRound(round) {
        const normalizedMatches = round.map(match => [...match].sort((a, b) => a - b));
        normalizedMatches.sort((a, b) => a[0] - b[0]);
        return normalizedMatches;
    }

    exportCurrentTableToCsv() {
        if (!this.currentResult || !Array.isArray(this.currentResult.schedule)) {
            alert("请先生成赛程。");
            return;
        }

        const { K } = this.currentConfig;
        const headers = ['轮次'];
        for (let i = 1; i <= K; i++) {
            headers.push(`第${i}局_1`, `第${i}局_2`, `第${i}局_3`, `第${i}局_4`);
        }

        const rows = [headers];
        this.currentResult.schedule.forEach((round, roundIndex) => {
            const row = [`第${roundIndex + 1}轮`];
            round.forEach(match => {
                const displayMatch = match.map(team => team + 1);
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
        link.download = `schedule_N${this.currentConfig.N}_M${this.currentConfig.M}_K${this.currentConfig.K}.csv`;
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
