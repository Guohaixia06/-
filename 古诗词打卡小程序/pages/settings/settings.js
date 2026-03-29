// pages/settings/settings.js
const app = getApp()

Page({
  data: {
    userSettings: {
      dailyGoal: 3,
      currentLevel: '初级',
      reminderTime: '08:00',
      soundEnabled: true,
      vibrationEnabled: true
    },
    levels: ['初级', '中级', '高级'],
    goalOptions: [1, 2, 3, 5, 10],
    showGoalSelector: false,
    showTimeSelector: false,
    userStats: {
      totalCheckIns: 0,
      consecutiveDays: 0,
      levelProgress: {}
    }
  },

  onLoad() {
    this.loadUserSettings();
    this.loadUserStats();
  },

  onShow() {
    this.loadUserSettings();
    this.loadUserStats();
  },

  loadUserSettings() {
    const userSettings = app.getUserSettings();
    this.setData({ userSettings });
  },

  loadUserStats() {
    const userProgress = app.globalData.userProgress;
    const levelProgress = app.getLevelProgress();
    
    this.setData({
      userStats: {
        totalCheckIns: userProgress.checkInHistory.length,
        consecutiveDays: userProgress.streakDays.length,
        levelProgress
      }
    });
  },

  showGoalSelector() {
    this.setData({ showGoalSelector: true });
  },

  hideGoalSelector() {
    this.setData({ showGoalSelector: false });
  },

  selectGoal(goal) {
    const newSettings = { ...this.data.userSettings, dailyGoal: goal };
    app.updateUserSettings(newSettings);
    this.setData({ 
      userSettings: newSettings,
      showGoalSelector: false 
    });
    
    wx.showToast({
      title: `每日目标已设置为${goal}首`,
      icon: 'success'
    });
  },

  showTimeSelector() {
    this.setData({ showTimeSelector: true });
  },

  hideTimeSelector() {
    this.setData({ showTimeSelector: false });
  },

  selectTime(e) {
    const time = e.detail.value;
    const newSettings = { ...this.data.userSettings, reminderTime: time };
    app.updateUserSettings(newSettings);
    this.setData({ 
      userSettings: newSettings,
      showTimeSelector: false 
    });
    
    // 设置提醒
    this.setReminder(time);
  },

  setReminder(time) {
    // 这里可以设置定时提醒功能
    wx.showToast({
      title: `提醒时间已设置为${time}`,
      icon: 'success'
    });
  },

  switchLevel(e) {
    const level = e.currentTarget.dataset.level;
    app.switchLevel(level);
    this.setData({ 
      'userSettings.currentLevel': level 
    });
    
    wx.showToast({
      title: `已切换到${level}`,
      icon: 'success'
    });
  },

  toggleSound() {
    const newSettings = { 
      ...this.data.userSettings, 
      soundEnabled: !this.data.userSettings.soundEnabled 
    };
    app.updateUserSettings(newSettings);
    this.setData({ userSettings: newSettings });
  },

  toggleVibration() {
    const newSettings = { 
      ...this.data.userSettings, 
      vibrationEnabled: !this.data.userSettings.vibrationEnabled 
    };
    app.updateUserSettings(newSettings);
    this.setData({ userSettings: newSettings });
  },

  resetProgress() {
    wx.showModal({
      title: '重置进度',
      content: '确定要重置所有学习进度吗？此操作不可恢复。',
      confirmText: '确定重置',
      confirmColor: '#F56C6C',
      success: (res) => {
        if (res.confirm) {
          this.performReset();
        }
      }
    });
  },

  performReset() {
    // 重置用户进度
    app.globalData.userProgress = {
      checkInHistory: [],
      checkInDates: {},
      streakDays: [],
      favorites: [],
      lastLoginDate: null,
      level: '初级',
      totalDays: 0
    };
    
    app.saveUserData();
    
    wx.showToast({
      title: '进度已重置',
      icon: 'success'
    });
    
    // 刷新页面数据
    this.loadUserStats();
  },

  exportData() {
    const userProgress = app.globalData.userProgress;
    const userSettings = app.getUserSettings();
    
    const exportData = {
      userProgress,
      userSettings,
      exportDate: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    
    wx.setClipboardData({
      data: dataStr,
      success: () => {
        wx.showToast({
          title: '学习数据已复制到剪贴板',
          icon: 'success'
        });
      }
    });
  },

  clearCache() {
    wx.showModal({
      title: '清除缓存',
      content: '确定要清除缓存数据吗？',
      confirmText: '确定清除',
      success: (res) => {
        if (res.confirm) {
          try {
            wx.clearStorageSync();
            wx.showToast({
              title: '缓存已清除',
              icon: 'success'
            });
          } catch (error) {
            wx.showToast({
              title: '清除失败',
              icon: 'none'
            });
          }
        }
      }
    });
  },

  getLevelProgress() {
    const level = this.data.userSettings.currentLevel;
    const levelProgress = this.data.userStats.levelProgress[level];
    
    if (levelProgress) {
      return {
        completed: levelProgress.completed,
        total: levelProgress.total,
        percentage: levelProgress.total > 0 ? Math.round((levelProgress.completed / levelProgress.total) * 100) : 0
      };
    }
    
    return { completed: 0, total: 0, percentage: 0 };
  },

  viewAchievements() {
    wx.navigateTo({
      url: '/pages/achievements/achievements'
    });
  },

  onShareAppMessage() {
    return {
      title: '古诗词背诵打卡小程序',
      path: '/pages/index/index'
    };
  }
})