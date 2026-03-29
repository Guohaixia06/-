// pages/index/index.js
const app = getApp()
const poemsData = require('../../data/poems.js')

Page({
  data: {
    today: '',
    userProgress: {
      consecutiveDays: 0,
      todayCheckIns: 0,
      totalCheckIns: 0,
      checkInHistory: [],
      todayCheckedIn: false,
      streakDays: []
    },
    userSettings: {
      dailyGoal: 3,
      currentLevel: '初级'
    },
    currentPoem: null,
    todayRecommendedPoem: null,
    rewardPoints: 0,
    recentAchievements: [],
    showCongratulation: false
  },

  onLoad() {
    this.initData();
  },

  onShow() {
    this.refreshData();
  },

  initData() {
    // 设置今日日期
    const today = app.getTodayDateString();
    this.setData({ today });

    // 加载用户进度
    this.loadUserProgress();
    
    // 加载用户设置
    this.loadUserSettings();

    // 加载推荐诗词
    this.loadRecommendedPoem();

    // 计算奖励积分
    this.calculateRewardPoints();
  },

  refreshData() {
    this.loadUserProgress();
    this.loadUserSettings();
    this.loadRecommendedPoem();
    this.calculateRewardPoints();
  },

  loadUserProgress() {
    const userProgress = app.globalData.userProgress;
    const today = app.getTodayDateString();
    
    // 检查今日打卡情况
    const todayCheckIns = userProgress.checkInHistory.filter(id => {
      const checkInDate = userProgress.checkInDates[id];
      return checkInDate === today;
    });

    const todayCheckedIn = todayCheckIns.length > 0;
    const consecutiveDays = app.calculateConsecutiveDays();

    this.setData({
      userProgress: {
        consecutiveDays,
        todayCheckIns: todayCheckIns.length,
        totalCheckIns: userProgress.checkInHistory.length,
        checkInHistory: userProgress.checkInHistory,
        todayCheckedIn,
        streakDays: userProgress.streakDays
      }
    });
  },

  loadUserSettings() {
    const userSettings = app.getUserSettings();
    this.setData({ userSettings });
  },

  loadRecommendedPoem() {
    const { currentLevel } = this.data.userSettings;
    const { checkInHistory } = this.data.userProgress;
    
    // 获取当前级别的所有诗词
    const poems = poemsData.getPoemsByLevel(currentLevel);
    
    // 找出已完成的诗词
    const completedPoems = poems.filter(poem => checkInHistory.includes(poem.id));
    
    // 找出未完成的诗词
    const uncompletedPoems = poems.filter(poem => !checkInHistory.includes(poem.id));
    
    // 如果还有未完成的诗词，随机推荐一首
    if (uncompletedPoems.length > 0) {
      const randomIndex = Math.floor(Math.random() * uncompletedPoems.length);
      this.setData({ 
        currentPoem: uncompletedPoems[randomIndex],
        todayRecommendedPoem: uncompletedPoems[randomIndex]
      });
    } else {
      // 如果全部完成，随机推荐一首复习
      const randomIndex = Math.floor(Math.random() * poems.length);
      this.setData({ 
        currentPoem: poems[randomIndex],
        todayRecommendedPoem: poems[randomIndex]
      });
    }
  },

  calculateRewardPoints() {
    const { consecutiveDays, totalCheckIns } = this.data.userProgress;
    
    // 基础积分
    let points = totalCheckIns * 10;
    
    // 连续打卡奖励
    if (consecutiveDays >= 7) {
      points += consecutiveDays * 5;
    } else if (consecutiveDays >= 3) {
      points += consecutiveDays * 3;
    } else {
      points += consecutiveDays * 2;
    }

    // 特殊成就奖励
    const achievements = this.checkAchievements();
    
    this.setData({
      rewardPoints: points,
      recentAchievements: achievements
    });
  },

  checkAchievements() {
    const { consecutiveDays, totalCheckIns, todayCheckIns } = this.data.userProgress;
    const achievements = [];

    if (consecutiveDays >= 7 && !this.hasAchievement('连续打卡7天')) {
      achievements.push({
        name: '持之以恒',
        icon: '🏆',
        description: '连续打卡7天获得'
      });
    }

    if (consecutiveDays >= 30 && !this.hasAchievement('连续打卡30天')) {
      achievements.push({
        name: '诗词达人',
        icon: '👑',
        description: '连续打卡30天获得'
      });
    }

    if (totalCheckIns >= 50 && !this.hasAchievement('背诵50首')) {
      achievements.push({
        name: '诗书满腹',
        icon: '📚',
        description: '累计背诵50首诗词'
      });
    }

    if (todayCheckIns >= 5 && !this.hasAchievement('一日五首')) {
      achievements.push({
        name: '勤奋学者',
        icon: '⭐',
        description: '单日背诵5首诗词'
      });
    }

    return achievements;
  },

  hasAchievement(name) {
    const savedAchievements = wx.getStorageSync('achievements') || [];
    return savedAchievements.some(achievement => achievement.name === name);
  },

  saveAchievement(achievement) {
    const savedAchievements = wx.getStorageSync('achievements') || [];
    if (!this.hasAchievement(achievement.name)) {
      savedAchievements.push({
        ...achievement,
        achievedDate: new Date().toISOString()
      });
      wx.setStorageSync('achievements', savedAchievements);
    }
  },

  goToLearn() {
    wx.switchTab({
      url: '/pages/learn/learn'
    });
  },

  goToRecommendedPoem() {
    if (this.data.currentPoem) {
      wx.navigateTo({
        url: `/pages/detail/detail?id=${this.data.currentPoem.id}`
      });
    }
  },

  goToSettings() {
    wx.navigateTo({
      url: '/pages/settings/settings'
    });
  },

  goToRewards() {
    wx.navigateTo({
      url: '/pages/rewards/rewards'
    });
  },

  quickCheckIn() {
    if (this.data.currentPoem) {
      this.goToRecommendedPoem();
    } else {
      wx.showToast({
        title: '请先选择诗词',
        icon: 'none'
      });
    }
  },

  showAchievementPopup() {
    const achievements = this.data.recentAchievements;
    if (achievements.length > 0) {
      achievements.forEach(achievement => {
        this.saveAchievement(achievement);
      });
      
      const achievementText = achievements.map(a => `${a.icon} ${a.name}`).join('\n');
      
      wx.showModal({
        title: '🎉 新成就解锁！',
        content: `${achievementText}\n\n获得新成就，继续加油！`,
        showCancel: false,
        confirmText: '太棒了'
      });
    }
  },

  checkDailyGoal() {
    const { dailyGoal } = this.data.userSettings;
    const { todayCheckIns } = this.data.userProgress;
    const completed = todayCheckIns >= dailyGoal;

    if (completed && !this.data.showCongratulation) {
      this.setData({ showCongratulation: true });
      this.showAchievementPopup();
    }
  },

  getProgressPercentage() {
    const { dailyGoal } = this.data.userSettings;
    const { todayCheckIns } = this.data.userProgress;
    return Math.min(Math.round((todayCheckIns / dailyGoal) * 100), 100);
  },

  getLevelProgress() {
    const { currentLevel } = this.data.userSettings;
    const poems = poemsData.getPoemsByLevel(currentLevel);
    const completedCount = poems.filter(poem => 
      this.data.userProgress.checkInHistory.includes(poem.id)
    ).length;
    
    return {
      completed: completedCount,
      total: poems.length,
      percentage: poems.length > 0 ? Math.round((completedCount / poems.length) * 100) : 0
    };
  },

  onShareAppMessage() {
    return {
      title: '一起来学习古诗词吧！',
      path: '/pages/index/index',
      imageUrl: '/assets/share-home.png'
    };
  },

  onShareTimeline() {
    return {
      title: '古诗词背诵打卡小程序',
      imageUrl: '/assets/share-home.png'
    };
  }
})