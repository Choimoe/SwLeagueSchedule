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
    render(schedule, encounters, gamesPlayed, teamCount, roundCount, matchPerRound, fullResult, teamNames = []) {
        this.renderStats(encounters, gamesPlayed, teamCount, fullResult, teamNames);
        this.renderScheduleTable(schedule, matchPerRound, teamNames);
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
    renderStats(encounters, gamesPlayed, teamCount, fullResult, teamNames = []) {
        const stats = this.calculateStats(encounters, gamesPlayed, teamCount);
        
        // 生成队伍出场统计表
        const gamesPlayedTableHtml = this.generateGamesPlayedTable(gamesPlayed, teamNames);
        
        // 生成对战次数分布统计
        const encounterStatsHtml = this.generateEncounterStats(encounters, teamCount);
        
        let optimizationInfo = '';
        if (fullResult && fullResult.iterations) {
            optimizationInfo = `
                <p style="margin-top: 12px; font-size: 0.9em; color: #666;">
                    <strong>优化次数</strong>：${fullResult.iterations}<br>
                    ${fullResult.workerCount ? `<strong>并行线程</strong>：${fullResult.workerCount}<br>` : ''}
                    <span style="color: #28a745;">最大对战次数：${stats.maxEncounter}</span> | 
                    <span style="color: #dc3545;">最小对战次数：${stats.minEncounter}</span>
                </p>
            `;
        }
        
        const statsHtml = `
            <div style="margin-bottom: 20px;">
                <p style="font-weight: 600; margin-bottom: 10px;">📊 队伍出场统计</p>
                ${gamesPlayedTableHtml}
            </div>
            <div style="margin-bottom: 20px;">
                <p style="font-weight: 600; margin-bottom: 10px;">🤝 队伍对战次数分布</p>
                ${encounterStatsHtml}
            </div>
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
     * 生成队伍出场统计表
     * @private
     */
    generateGamesPlayedTable(gamesPlayed, teamNames = []) {
        const maxGames = Math.max(...gamesPlayed);
        const minGames = Math.min(...gamesPlayed);
        
        let tableHtml = `<p style="font-size: 0.9em; color: #666; margin-bottom: 8px;">最多出场：<strong>${maxGames}场</strong> | 最少出场：<strong>${minGames}场</strong></p>`;
        
        // 统计出场次数分布
        const distribution = {};
        gamesPlayed.forEach((games, index) => {
            if (!distribution[games]) {
                distribution[games] = [];
            }
            const teamName = this.getTeamLabel(index, teamNames);
            distribution[games].push(teamName);
        });
        
        // 按出场次数从高到低排序
        tableHtml += '<table style="margin-top: 8px; font-size: 0.9em;">';
        tableHtml += '<tr style="background-color: #e9ecef;"><th>出场次数</th><th>队伍</th></tr>';
        
        Object.keys(distribution)
            .map(Number)
            .sort((a, b) => b - a)
            .forEach(games => {
                const teams = distribution[games].join('、');
                tableHtml += `<tr><td style="text-align: center; padding: 6px;">${games}</td><td style="padding: 6px;">${teams}</td></tr>`;
            });
        
        tableHtml += '</table>';
        return tableHtml;
    }

    /**
     * 生成队伍对战次数分布统计
     * @private
     */
    generateEncounterStats(encounters, teamCount) {
        // 统计对战次数分布
        const distribution = {};
        const pairs = [];
        
        for (let i = 0; i < teamCount; i++) {
            for (let j = i + 1; j < teamCount; j++) {
                const times = encounters[i][j];
                if (!distribution[times]) {
                    distribution[times] = 0;
                }
                distribution[times]++;
                pairs.push({ team1: i, team2: j, times });
            }
        }
        
        // 按对战次数从高到低排序
        let tableHtml = '<table style="font-size: 0.9em;">';
        tableHtml += '<tr style="background-color: #e9ecef;"><th>对战次数</th><th>队伍对数</th></tr>';
        
        Object.keys(distribution)
            .map(Number)
            .sort((a, b) => b - a)
            .forEach(times => {
                const count = distribution[times];
                tableHtml += `<tr><td style="text-align: center; padding: 6px;">${times}</td><td style="padding: 6px;">${count} 对队伍</td></tr>`;
            });
        
        tableHtml += '</table>';
        return tableHtml;
    }

    /**
     * 渲染赛程表格
     * @param {Array<Array<Array<number>>>} schedule - 赛程
     * @param {number} matchPerRound - 每轮开局数
     */
    renderScheduleTable(schedule, matchPerRound, teamNames = []) {
        this.renderTableHead(matchPerRound);
        this.renderTableBody(schedule, teamNames);
    }

    /**
     * 渲染表格头部
     * @private
     */
    renderTableHead(matchPerRound) {
        let thead = '<th>轮次</th>';
        for (let i = 1; i <= matchPerRound; i++) {
            const cls = i === matchPerRound ? '' : ' class="match-cell"';
            thead += `<th${cls}>${i}局</th>`;
        }
        this.scheduleHead.innerHTML = thead;
    }

    /**
     * 渲染表格体
     * @private
     */
    renderTableBody(schedule, teamNames = []) {
        let tbody = '';
        schedule.forEach((round, index) => {
            let row = `<tr><td><strong>第 ${index + 1} 轮</strong></td>`;
            round.forEach((match, matchIndex) => {
                const displayMatch = match.map(t => this.getTeamLabel(t, teamNames));
                const tdClass = matchIndex === round.length - 1 ? 'match-cell-last' : 'match-cell';
                row += `<td class="${tdClass}">
                    <div class="team-grid">
                        <div class="team-box">${displayMatch[0]}</div>
                        <div class="team-box">${displayMatch[1]}</div>
                        <div class="team-box">${displayMatch[2]}</div>
                        <div class="team-box">${displayMatch[3]}</div>
                    </div>
                </td>`;
            });
            row += '</tr>';
            tbody += row;
        });
        this.scheduleBody.innerHTML = tbody;
    }

    getTeamLabel(teamIndex, teamNames) {
        if (Array.isArray(teamNames) && teamNames[teamIndex]) {
            return teamNames[teamIndex];
        }
        return String(teamIndex + 1);
    }
}
