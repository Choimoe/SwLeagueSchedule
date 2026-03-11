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
        this.generateBtn = document.querySelector('button[onclick="app.generateSchedule()"]');
        
        this.renderer = new ScheduleRenderer(
            'resultArea',
            'statsArea',
            'scheduleHead',
            'scheduleBody'
        );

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
        [this.teamCountInput, this.roundCountInput, this.matchPerRoundInput].forEach(input => {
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
        try {
            const N = parseInt(this.teamCountInput.value || 10);
            const M = parseInt(this.roundCountInput.value || 60);
            const K = parseInt(this.matchPerRoundInput.value || 2);

            // 创建并运行调度生成器
            const generator = new ScheduleGenerator(N, M, K);
            const result = generator.generate();

            // 渲染结果
            this.renderer.render(
                result.schedule,
                result.encounters,
                result.gamesPlayed,
                N,
                M,
                K
            );
        } catch (error) {
            alert(`错误：${error.message}`);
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

/**
 * 全局方法以支持内联事件处理（后续可以移除）
 */
function generateSchedule() {
    if (app) {
        app.generateSchedule();
    }
}
