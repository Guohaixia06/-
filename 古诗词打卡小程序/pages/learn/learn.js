// pages/learn/learn.js
const poemsData = require('../../data/poems.js')
const app = getApp()

Page({
  data: {
    currentLevel: '初级',
    levels: ['初级', '中级', '高级'],
    poems: [],
    completedPoems: [],
    searchKeyword: '',
    levelStats: {
      '初级': { total: 0, completed: 0 },
      '中级': { total: 0, completed: 0 },
      '高级': { total: 0, completed: 0 }
    }
  },

  onLoad() {
    this.loadPoems();
    this.loadCompletedPoems();
    this.calculateStats();
  },

  onShow() {
    // 页面显示时刷新数据
    this.loadPoems();
    this.loadCompletedPoems();
    this.calculateStats();
  },

  loadPoems() {
    const poems = poemsData.getPoemsByLevel(this.data.currentLevel);
    this.setData({ poems });
  },

  loadCompletedPoems() {
    const userProgress = app.globalData.userProgress;
    const completedIds = userProgress.checkInHistory;
    const completedPoems = completedIds.map(id => poemsData.getPoemById(id)).filter(Boolean);
    this.setData({ completedPoems });
  },

  calculateStats() {
    const stats = {
      '初级': { 
        total: poemsData.primary.length, 
        completed: this.countCompletedByLevel('初级') 
      },
      '中级': { 
        total: poemsData.intermediate.length, 
        completed: this.countCompletedByLevel('中级') 
      },
      '高级': { 
        total: poemsData.advanced.length, 
        completed: this.countCompletedByLevel('高级') 
      }
    };
    this.setData({ levelStats: stats });
  },

  countCompletedByLevel(level) {
    const poems = poemsData.getPoemsByLevel(level);
    const completedIds = app.globalData.userProgress.checkInHistory;
    return poems.filter(poem => completedIds.includes(poem.id)).length;
  },

  switchLevel(e) {
    const level = e.currentTarget.dataset.level;
    this.setData({ 
      currentLevel: level,
      searchKeyword: ''
    });
    app.switchLevel(level);
    this.loadPoems();
  },

  onSearchInput(e) {
    const keyword = e.detail.value;
    this.setData({ searchKeyword: keyword });
    
    if (keyword.trim()) {
      const searchResults = poemsData.searchPoems(keyword);
      this.setData({ poems: searchResults });
    } else {
      this.loadPoems();
    }
  },

  goToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/detail/detail?id=${id}`
    });
  },

  onClearSearch() {
    this.setData({ searchKeyword: '' });
    this.loadPoems();
  },

  isCompleted(poemId) {
    return app.globalData.userProgress.checkInHistory.includes(poemId);
  },

  getProgressPercentage() {
    const stats = this.data.levelStats[this.data.currentLevel];
    if (stats.total === 0) return 0;
    return Math.round((stats.completed / stats.total) * 100);
  }
})