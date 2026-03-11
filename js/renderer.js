/**
 * 赛程渲染器
 * 负责将生成的赛程数据渲染到 DOM 中
 */

class ScheduleRenderer {
    /**
     * 构造函数
     * @param {string} resultsAreaId - 结果区域容器ID
     * @param {string} statsAreaId - 统计信息区域ID
     * @param {string} scheduleHeadId - 表格头部ID
     * @param {string} scheduleBodyId - 表格体ID
     */
    constructor(resultsAreaId, statsAreaId, scheduleHeadId, scheduleBodyId, progressAreaId) {
        this.resultsArea = document.getElementById(resultsAreaId);
        this.statsArea = document.getElementById(statsAreaId);
        this.scheduleHead = document.getElementById(scheduleHeadId);
        this.scheduleBody = document.getElementById(scheduleBodyId);
        this.progressArea = progressAreaId ? document.getElementById(progressAreaId) : null;
    }

    /**
     * 渲染计算进度
     * @param {number} current - 当前迭代
     * @param {number} total - 总迭代数
     */
    renderProgress(current, total) {
        if (!this.progressArea) return;
        const percentage = Math.round((current / total) * 100);
        this.progressArea.style.display = 'block';
        this.progressArea.innerHTML = `
            <div style="margin-bottom: 10px;">
                <strong>优化进度：${current}/${total}（${percentage}%）</strong>
            </div>
            <div style="width: 100%; background-color: #e9ecef; border-radius: 4px; height: 20px; overflow: hidden;">
                <div style="width: ${percentage}%; background-color: #28a745; height: 100%; transition: width 0.1s;"></div>
            </div>
        `;
    }
    /**
     * 渲染整个赛程结果
     * @param {Array<Array<Array<number>>>} schedule - 赛程
     * @param {Array<Array<number>>} encounters - 相遇矩阵
     * @param {Array<number>} gamesPlayed - 出场次数
     * @param {number} teamCount - 总队伍数
     * @param {number} roundCount - 比赛轮数
     * @param {number} matchPerRound - 每轮开局数
     */
    render(schedule, encounters, gamesPlayed, teamCount, roundCount, matchPerRound, fullResult) {
        this.renderStats(encounters, gamesPlayed, teamCount, fullResult);
        this.renderScheduleTable(schedule, matchPerRound);
        this.resultsArea.style.display = 'block';
        
        // 隐藏进度条
        if (this.progressArea) {
            this.progressArea.style.display = 'none';
        }
    }

    /**
     * 渲染统计信息
     * @param {Array<Array<number>>} encounters - 相遇矩阵
     * @param {Array<number>} gamesPlayed - 出场次数
     * @param {number} teamCount - 总队伍数
     */
    renderStats(encounters, gamesPlayed, teamCount, fullResult) {
        const stats = this.calculateStats(encounters, gamesPlayed, teamCount);
        
        const isBalanced = stats.maxGames === stats.minGames;
        const balanceStatus = isBalanced 
            ? `✓ 完美均衡：每支队伍出场 ${stats.maxGames} 次`
            : `✗ 差值 ${stats.maxGames - stats.minGames}（最高 ${stats.maxGames} 次，最低 ${stats.minGames} 次）`;
        
        let optimizationInfo = '';
        if (fullResult && fullResult.iterations) {
            optimizationInfo = `
                <p style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #dee2e6;">
                    <strong>🏆 优化结果</strong>（从 ${fullResult.iterations} 次计算中选取）<br>
                    <span style="font-size: 0.9em; color: #28a745;">✓ 最优相遇碰撞度：${fullResult.optimizationInfo.maxEncounter}</span><br>
                    <span style="font-size: 0.9em; color: #17a2b8;">◆ 相遇最少次数：${fullResult.optimizationInfo.minEncounter}</span>
                </p>
            `;
        }
        
        const statsHtml = `
            <p><strong>📊 出场均衡性：</strong>${balanceStatus}</p>
            <p><strong>🎯 相遇碰撞度评分（越小越好）：</strong><span style="color: #d9534f; font-size: 1.1em; font-weight: bold;">${stats.maxEncounter}</span></p>
            <p style="margin-bottom: 0; font-size: 0.9em; color: #666;">
                相遇范围：最多 ${stats.maxEncounter} 次，最少 ${stats.minEncounter} 次
            </p>
            ${optimizationInfo}
        `;
        
        this.statsArea.innerHTML = statsHtml;
    }

    /**
     * 计算统计数据
     * @private
     */
    calculateStats(encounters, gamesPlayed, teamCount) {
        const maxGames = Math.max(...gamesPlayed);
        const minGames = Math.min(...gamesPlayed);
        
        let maxEncounter = 0;
        let minEncounter = Infinity;
        
        for (let i = 0; i < teamCount; i++) {
            for (let j = i + 1; j < teamCount; j++) {
                if (encounters[i][j] > maxEncounter) maxEncounter = encounters[i][j];
                if (encounters[i][j] < minEncounter) minEncounter = encounters[i][j];
            }
        }

        return { maxGames, minGames, maxEncounter, minEncounter };
    }

    /**
     * 渲染赛程表格
     * @param {Array<Array<Array<number>>>} schedule - 赛程
     * @param {number} matchPerRound - 每轮开局数
     */
    renderScheduleTable(schedule, matchPerRound) {
        this.renderTableHead(matchPerRound);
        this.renderTableBody(schedule);
    }

    /**
     * 渲染表格头部
     * @private
     */
    renderTableHead(matchPerRound) {
        let thead = '<th>轮次 \\ 小局</th>';
        for (let i = 1; i <= matchPerRound; i++) {
            thead += `<th>第 ${i} 局</th>`;
        }
        this.scheduleHead.innerHTML = thead;
    }

    /**
     * 渲染表格体
     * @private
     */
    renderTableBody(schedule) {
        let tbody = '';
        schedule.forEach((round, index) => {
            let row = `<tr><td><strong>第 ${index + 1} 轮</strong></td>`;
            round.forEach(match => {
                // 队伍编号从 1 开始显示
                const displayMatch = match
                    .map(t => t + 1)
                    .sort((a, b) => a - b);
                row += `<td>${displayMatch.join(', ')}</td>`;
            });
            row += '</tr>';
            tbody += row;
        });
        this.scheduleBody.innerHTML = tbody;
    }
}
