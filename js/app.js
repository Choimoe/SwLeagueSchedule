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

        this.renderer = new ScheduleRenderer(
            'resultArea',
            'statsArea',
            'scheduleHead',
            'scheduleBody',
            'progressArea'
        );

        this.isGenerating = false;

        this.initializeEventListeners();
    }

    /**
     * 初始化事件监听器
     */
    initializeEventListeners() {
        if (this.generateBtn) {
            this.generateBtn.addEventListener('click', () => this.generateSchedule());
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
                } catch (error) {
                    alert(`错误：${error.message}`);
                } finally {
                    this.isGenerating = false;
                    this.generateBtn.disabled = false;
                    this.generateBtn.textContent = "生成赛程";
                }
            }, 0);
        } catch (error) {
            alert(`错误：${error.message}`);
            this.isGenerating = false;
            this.generateBtn.disabled = false;
            this.generateBtn.textContent = "生成赛程";
        }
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
