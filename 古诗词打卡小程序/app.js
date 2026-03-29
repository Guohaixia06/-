// app.js
const poemsData = require('./data/poems.js')

App({
  globalData: {
    userProgress: {
      checkInHistory: [],          // 已打卡的诗词ID列表
      checkInDates: {},            // 每首诗词的打卡日期
      streakDays: [],              // 连续打卡日期
      favorites: [],               // 收藏的诗词ID
      lastLoginDate: null,         // 上次登录日期
      level: '初级',               // 当前级别
      totalDays: 0                 // 总打卡天数
    },
    userSettings: {
      dailyGoal: 3,                // 每日目标
      currentLevel: '初级',        // 当前级别
      reminderTime: '08:00',       // 提醒时间
      soundEnabled: true,          // 声音开关
      vibrationEnabled: true       // 震动开关
    },
    levels: ['初级', '中级', '高级'],
    levelColors: {
      '初级': '#8B4513', // 棕色
      '中级': '#DAA520', // 金色
      '高级': '#FFD700'  // 紫金色
    }
  },

  onLaunch() {
    this.loadUserData();
    this.checkDailyReset();
    this.initFirstLogin();
  },

  onShow() {
    this.checkDailyReset();
  },

  // 初始化首次登录
  initFirstLogin() {
    const hasLaunched = wx.getStorageSync('hasLaunched');
    if (!hasLaunched) {
      // 首次启动，初始化数据
      this.saveUserData();
      wx.setStorageSync('hasLaunched', true);
      
      // 显示欢迎引导
      wx.showModal({
        title: '🎉 欢迎使用古诗词背诵打卡',
        content: '开始您的诗词学习之旅吧！\n\n每日坚持背诵，循序渐进提升。',
        showCancel: false,
        confirmText: '开始学习'
      });
    }
  },

  // 加载用户数据
  loadUserData() {
    try {
      const savedProgress = wx.getStorageSync('userProgress');
      const savedSettings = wx.getStorageSync('userSettings');
      
      if (savedProgress) {
        this.globalData.userProgress = { ...this.globalData.userProgress, ...savedProgress };
      }
      
      if (savedSettings) {
        this.globalData.userSettings = { ...this.globalData.userSettings, ...savedSettings };
      }
    } catch (error) {
      console.error('加载用户数据失败:', error);
    }
  },

  // 保存用户数据
  saveUserData() {
    try {
      wx.setStorageSync('userProgress', this.globalData.userProgress);
      wx.setStorageSync('userSettings', this.globalData.userSettings);
    } catch (error) {
      console.error('保存用户数据失败:', error);
    }
  },

  // 检查每日重置
  checkDailyReset() {
    const today = this.getTodayDateString();
    const lastLoginDate = this.globalData.userProgress.lastLoginDate;
    
    if (lastLoginDate !== today) {
      // 新的一天，检查是否需要重置今日打卡状态
      if (lastLoginDate) {
        const lastDate = new Date(lastLoginDate);
        const todayDate = new Date(today);
        const diffTime = todayDate - lastDate;
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        // 如果超过一天，需要检查连续打卡
        if (diffDays > 1) {
          // 连续打卡中断
          this.globalData.userProgress.streakDays = [];
          this.globalData.userProgress.consecutiveDays = 0;
        } else if (diffDays === 1) {
          // 连续打卡继续
          this.globalData.userProgress.streakDays.push(today);
          this.globalData.userProgress.consecutiveDays = this.globalData.userProgress.streakDays.length;
        }
      } else {
        // 首次登录
        this.globalData.userProgress.streakDays = [today];
        this.globalData.userProgress.consecutiveDays = 1;
      }
      
      this.globalData.userProgress.lastLoginDate = today;
      this.globalData.userProgress.totalDays++;
      this.saveUserData();
    }
  },

  // 获取今天的日期字符串
  getTodayDateString() {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  },

  // 打卡诗词
  checkInPoem(poemId) {
    const today = this.getTodayDateString();
    const userProgress = this.globalData.userProgress;
    
    // 检查这首诗词今天是否已经打卡
    if (userProgress.checkInDates[poemId] === today) {
      return false; // 今天已经打卡过了
    }
    
    // 添加到打卡历史
    userProgress.checkInHistory.push(poemId);
    userProgress.checkInDates[poemId] = today;
    
    // 检查并更新连续打卡
    if (!userProgress.streakDays.includes(today)) {
      userProgress.streakDays.push(today);
      userProgress.consecutiveDays = userProgress.streakDays.length;
    }
    
    this.saveUserData();
    return true;
  },

  // 计算连续打卡天数
  calculateConsecutiveDays() {
    return this.globalData.userProgress.streakDays.length;
  },

  // 获取用户设置
  getUserSettings() {
    return this.globalData.userSettings;
  },

  // 更新用户设置
  updateUserSettings(newSettings) {
    this.globalData.userSettings = { ...this.globalData.userSettings, ...newSettings };
    this.saveUserData();
    return this.globalData.userSettings;
  },

  // 切换级别
  switchLevel(level) {
    this.globalData.userProgress.level = level;
    this.globalData.userSettings.currentLevel = level;
    this.saveUserData();
  },

  // 添加收藏
  addToFavorites(poemId) {
    if (!this.globalData.userProgress.favorites.includes(poemId)) {
      this.globalData.userProgress.favorites.push(poemId);
      this.saveUserData();
      return true;
    }
    return false;
  },

  // 移除收藏
  removeFromFavorites(poemId) {
    const index = this.globalData.userProgress.favorites.indexOf(poemId);
    if (index > -1) {
      this.globalData.userProgress.favorites.splice(index, 1);
      this.saveUserData();
      return true;
    }
    return false;
  },

  // 获取打卡统计
  getCheckInStats() {
    const userProgress = this.globalData.userProgress;
    const today = this.getTodayDateString();
    
    const todayCheckIns = userProgress.checkInHistory.filter(id => {
      return userProgress.checkInDates[id] === today;
    });
    
    const consecutiveDays = this.calculateConsecutiveDays();
    const totalCheckIns = userProgress.checkInHistory.length;
    
    // 获取本周打卡数据
    const thisWeekData = this.getThisWeekData();
    
    return {
      todayCheckIns: todayCheckIns.length,
      consecutiveDays,
      totalCheckIns,
      thisWeekData,
      levelProgress: this.getLevelProgress()
    };
  },

  // 获取本周打卡数据
  getThisWeekData() {
    const today = new Date();
    const weekData = [];
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      
      const checkInCount = this.globalData.userProgress.checkInHistory.filter(id => {
        return this.globalData.userProgress.checkInDates[id] === dateStr;
      }).length;
      
      weekData.push({
        date: dateStr,
        dayName: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()],
        checkInCount,
        checked: checkInCount > 0
      });
    }
    
    return weekData;
  },

  // 获取各级别进度
  getLevelProgress() {
    return {
      '初级': {
        total: poemsData.primary.length,
        completed: poemsData.primary.filter(poem => 
          this.globalData.userProgress.checkInHistory.includes(poem.id)
        ).length
      },
      '中级': {
        total: poemsData.intermediate.length,
        completed: poemsData.intermediate.filter(poem => 
          this.globalData.userProgress.checkInHistory.includes(poem.id)
        ).length
      },
      '高级': {
        total: poemsData.advanced.length,
        completed: poemsData.advanced.filter(poem => 
          this.globalData.userProgress.checkInHistory.includes(poem.id)
        ).length
      }
    };
  }
})