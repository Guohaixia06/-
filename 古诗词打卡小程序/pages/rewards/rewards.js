// pages/rewards/rewards.js
const app = getApp()

Page({
  data: {
    rewardPoints: 0,
    achievements: [],
    rewards: [
      { id: 1, name: '诗词徽章', icon: '🏅', description: '累计打卡10首', points: 50, unlocked: false },
      { id: 2, name: '文曲星', icon: '⭐', description: '累计打卡50首', points: 100, unlocked: false },
      { id: 3, name: '诗仙', icon: '👑', description: '累计打卡100首', points: 200, unlocked: false },
      { id: 4, name: '坚持达人', icon: '🔥', description: '连续打卡7天', points: 80, unlocked: false },
      { id: 5, name: '毅力之星', icon: '💪', description: '连续打卡30天', points: 150, unlocked: false },
      { id: 6, name: '诗词大师', icon: '📚', description: '完成全部初级诗词', points: 300, unlocked: false },
      { id: 7, name: '博学多才', icon: '🎓', description: '完成全部中级诗词', points: 500, unlocked: false },
      { id: 8, name: '学富五车', icon: '🏆', description: '完成全部高级诗词', points: 800, unlocked: false },
      { id: 9, name: '勤奋学者', icon: '📖', description: '单日打卡5首', points: 60, unlocked: false },
      { id: 10, name: '每日坚持', icon: '📅', description: '连续打卡3天', points: 40, unlocked: false }
    ],
    levelRewards: {
      '初级': { completed: 0, total: 0, percentage: 0 },
      '中级': { completed: 0, total: 0, percentage: 0 },
      '高级': { completed: 0, total: 0, percentage: 0 }
    },
    exchangeShop: [
      { id: 1, name: '精美书签', icon: '📜', points: 100, description: '古诗词主题书签' },
      { id: 2, name: '诗词壁纸', icon: '🖼️', points: 150, description: '高清诗词壁纸' },
      { id: 3, name: '诗词课程', icon: '🎥', points: 300, description: '名师诗词讲解课程' },
      { id: 4, name: '诗词合集', icon: '📚', points: 500, description: '精选诗词合集电子书' },
      { id: 5, name: '诗词笔记本', icon: '📓', points: 200, description: '古诗词主题笔记本' },
      { id: 6, name: '诗词台历', icon: '📆', points: 250, description: '诗词主题台历' }
    ],
    selectedExchangeItem: null,
    showExchangeConfirm: false
  },

  onLoad() {
    this.loadRewardData();
    this.loadAchievements();
    this.loadLevelRewards();
  },

  onShow() {
    this.loadRewardData();
    this.loadAchievements();
    this.loadLevelRewards();
  },

  loadRewardData() {
    const userProgress = app.globalData.userProgress;
    const consecutiveDays = userProgress.streakDays.length;
    const totalCheckIns = userProgress.checkInHistory.length;
    
    // 计算奖励积分
    let points = totalCheckIns * 10;
    if (consecutiveDays >= 7) {
      points += consecutiveDays * 5;
    } else if (consecutiveDays >= 3) {
      points += consecutiveDays * 3;
    } else {
      points += consecutiveDays * 2;
    }

    // 更新奖励解锁状态
    const updatedRewards = this.data.rewards.map(reward => {
      let unlocked = false;
      
      switch(reward.id) {
        case 1: unlocked = totalCheckIns >= 10; break;
        case 2: unlocked = totalCheckIns >= 50; break;
        case 3: unlocked = totalCheckIns >= 100; break;
        case 4: unlocked = consecutiveDays >= 7; break;
        case 5: unlocked = consecutiveDays >= 30; break;
        case 6: unlocked = this.checkLevelCompletion('初级'); break;
        case 7: unlocked = this.checkLevelCompletion('中级'); break;
        case 8: unlocked = this.checkLevelCompletion('高级'); break;
        case 9: unlocked = this.checkTodayHighCount(); break;
        case 10: unlocked = consecutiveDays >= 3; break;
      }
      
      return { ...reward, unlocked };
    });

    this.setData({ 
      rewardPoints: points,
      rewards: updatedRewards
    });
  },

  checkLevelCompletion(level) {
    const levelProgress = app.getLevelProgress();
    const progress = levelProgress[level];
    return progress && progress.completed >= progress.total;
  },

  checkTodayHighCount() {
    const today = app.getTodayDateString();
    const userProgress = app.globalData.userProgress;
    const todayCheckIns = userProgress.checkInHistory.filter(id => {
      return userProgress.checkInDates[id] === today;
    }).length;
    return todayCheckIns >= 5;
  },

  loadAchievements() {
    try {
      const savedAchievements = wx.getStorageSync('achievements') || [];
      this.setData({ achievements: savedAchievements });
    } catch (error) {
      console.error('加载成就失败:', error);
      this.setData({ achievements: [] });
    }
  },

  loadLevelRewards() {
    const levelProgress = app.getLevelProgress();
    
    this.setData({
      levelRewards: {
        '初级': {
          completed: levelProgress['初级'].completed,
          total: levelProgress['初级'].total,
          percentage: levelProgress['初级'].percentage
        },
        '中级': {
          completed: levelProgress['中级'].completed,
          total: levelProgress['中级'].total,
          percentage: levelProgress['中级'].percentage
        },
        '高级': {
          completed: levelProgress['高级'].completed,
          total: levelProgress['高级'].total,
          percentage: levelProgress['高级'].percentage
        }
      }
    });
  },

  showRewardDetail(e) {
    const reward = e.currentTarget.dataset.reward;
    
    wx.showModal({
      title: `${reward.icon} ${reward.name}`,
      content: `${reward.description}\n\n奖励积分: ${reward.points}`,
      showCancel: false,
      confirmText: '知道了'
    });
  },

  showExchangeDetail(e) {
    const item = e.currentTarget.dataset.item;
    const canExchange = this.data.rewardPoints >= item.points;
    
    wx.showModal({
      title: `${item.icon} ${item.name}`,
      content: `${item.description}\n\n所需积分: ${item.points}\n当前积分: ${this.data.rewardPoints}`,
      confirmText: canExchange ? '兑换' : '关闭',
      cancelText: '关闭',
      confirmColor: canExchange ? '#8B4513' : '#999',
      success: (res) => {
        if (res.confirm && canExchange) {
          this.showExchangeConfirm(item);
        }
      }
    });
  },

  showExchangeConfirm(item) {
    this.setData({ 
      selectedExchangeItem: item,
      showExchangeConfirm: true
    });
  },

  hideExchangeConfirm() {
    this.setData({ 
      selectedExchangeItem: null,
      showExchangeConfirm: false
    });
  },

  confirmExchange() {
    const item = this.data.selectedExchangeItem;
    if (!item) return;

    if (this.data.rewardPoints >= item.points) {
      // 扣除积分
      const newPoints = this.data.rewardPoints - item.points;
      
      // 这里可以添加实际的兑换逻辑
      // 比如生成兑换码、记录兑换历史等
      
      wx.showModal({
        title: '兑换成功',
        content: `您已成功兑换《${item.name}》！\n\n消耗${item.points}积分，剩余${newPoints}积分`,
        showCancel: false,
        confirmText: '太棒了',
        success: () => {
          this.setData({ 
            rewardPoints: newPoints,
            selectedExchangeItem: null,
            showExchangeConfirm: false
          });
        }
      });
    } else {
      wx.showToast({
        title: '积分不足',
        icon: 'none'
      });
    }
  },

  shareRewards() {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
  },

  onShareAppMessage() {
    return {
      title: '我在古诗词打卡小程序获得了成就！',
      path: '/pages/index/index',
      imageUrl: '/assets/share-rewards.png'
    };
  },

  onShareTimeline() {
    return {
      title: '古诗词背诵打卡 - 奖励中心',
      imageUrl: '/assets/share-rewards.png'
    };
  },

  calculateLevelProgress(level) {
    const progress = this.data.levelRewards[level];
    return progress ? {
      completed: progress.completed,
      total: progress.total,
      percentage: progress.percentage
    } : { completed: 0, total: 0, percentage: 0 };
  },

  getUnlockedCount() {
    return this.data.rewards.filter(reward => reward.unlocked).length;
  },

  getTotalRewardsCount() {
    return this.data.rewards.length;
  }
})