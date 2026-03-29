// pages/search/search.js
const poemsData = require('../../data/poems.js')

Page({
  data: {
    searchKeyword: '',
    searchResults: [],
    searchHistory: [],
    hotKeywords: ['李白', '杜甫', '苏轼', '思乡', '春天', '月亮', '爱国', '送别'],
    searchCategories: [
      { name: '唐诗', icon: '📜', count: 0 },
      { name: '宋词', icon: '🎭', count: 0 },
      { name: '诗经', icon: '📚', count: 0 },
      { name: '楚辞', icon: '🌸', count: 0 },
      { name: '边塞', icon: '🏰', count: 0 },
      { name: '山水', icon: '⛰️', count: 0 },
      { name: '爱情', icon: '💕', count: 0 },
      { name: '送别', icon: '👋', count: 0 }
    ],
    filterOptions: ['全部', '初级', '中级', '高级'],
    selectedFilter: '全部',
    showFilterMenu: false,
    sortBy: 'relevance', // relevance, level, dynasty
    isSearching: false
  },

  onLoad() {
    this.loadSearchHistory();
    this.calculateCategoryCounts();
  },

  onShow() {
    this.loadSearchHistory();
    this.calculateCategoryCounts();
  },

  loadSearchHistory() {
    try {
      const history = wx.getStorageSync('searchHistory') || [];
      this.setData({ searchHistory: history.slice(0, 10) }); // 只保留最近10条
    } catch (error) {
      console.error('加载搜索历史失败:', error);
      this.setData({ searchHistory: [] });
    }
  },

  calculateCategoryCounts() {
    const categories = this.data.searchCategories;
    const updatedCategories = categories.map(category => {
      let count = 0;
      
      // 根据关键词统计诗词数量
      this.data.searchResults.forEach(poem => {
        if (poem.keywords.includes(category.name) || 
            poem.title.includes(category.name) ||
            poem.dynasty.includes(category.name)) {
          count++;
        }
      });
      
      return { ...category, count };
    });
    
    this.setData({ searchCategories: updatedCategories });
  },

  onSearchInput(e) {
    const keyword = e.detail.value.trim();
    this.setData({ searchKeyword: keyword });
    
    if (keyword.length > 0) {
      this.performSearch(keyword);
    } else {
      this.setData({ searchResults: [], isSearching: false });
    }
  },

  onSearchConfirm() {
    const keyword = this.data.searchKeyword.trim();
    if (keyword) {
      this.performSearch(keyword);
      this.saveToHistory(keyword);
    }
  },

  performSearch(keyword) {
    this.setData({ isSearching: true });
    
    // 模拟AI搜索效果
    const results = poemsData.searchPoems(keyword);
    
    // 根据筛选条件过滤
    let filteredResults = results;
    if (this.data.selectedFilter !== '全部') {
      const levelMap = {
        '初级': 'primary',
        '中级': 'intermediate', 
        '高级': 'advanced'
      };
      const targetLevel = levelMap[this.data.selectedFilter];
      if (targetLevel) {
        filteredResults = results.filter(poem => {
          return poemsData[targetLevel].some(p => p.id === poem.id);
        });
      }
    }
    
    // 根据排序方式排序
    if (this.data.sortBy === 'level') {
      const levelOrder = { '初级': 1, '中级': 2, '高级': 3 };
      filteredResults.sort((a, b) => levelOrder[a.difficulty] - levelOrder[b.difficulty]);
    }
    
    this.setData({ 
      searchResults: filteredResults,
      isSearching: false
    });
    
    this.calculateCategoryCounts();
  },

  saveToHistory(keyword) {
    try {
      let history = wx.getStorageSync('searchHistory') || [];
      
      // 移除已存在的相同关键词
      history = history.filter(item => item !== keyword);
      
      // 添加到开头
      history.unshift(keyword);
      
      // 只保留最近20条
      history = history.slice(0, 20);
      
      wx.setStorageSync('searchHistory', history);
      this.setData({ searchHistory: history.slice(0, 10) });
    } catch (error) {
      console.error('保存搜索历史失败:', error);
    }
  },

  searchByKeyword(e) {
    const keyword = e.currentTarget.dataset.keyword;
    this.setData({ searchKeyword: keyword });
    this.performSearch(keyword);
    this.saveToHistory(keyword);
  },

  searchByCategory(e) {
    const category = e.currentTarget.dataset.category;
    this.setData({ searchKeyword: category });
    this.performSearch(category);
    this.saveToHistory(category);
  },

  clearHistory() {
    wx.showModal({
      title: '清除搜索历史',
      content: '确定要清除所有搜索历史吗？',
      confirmText: '确定清除',
      confirmColor: '#F56C6C',
      success: (res) => {
        if (res.confirm) {
          try {
            wx.removeStorageSync('searchHistory');
            this.setData({ searchHistory: [] });
            wx.showToast({
              title: '搜索历史已清除',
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

  clearSearch() {
    this.setData({ 
      searchKeyword: '',
      searchResults: [],
      isSearching: false
    });
  },

  showFilterMenu() {
    this.setData({ showFilterMenu: true });
  },

  hideFilterMenu() {
    this.setData({ showFilterMenu: false });
  },

  selectFilter(e) {
    const filter = e.currentTarget.dataset.filter;
    this.setData({ 
      selectedFilter: filter,
      showFilterMenu: false
    });
    
    if (this.data.searchKeyword) {
      this.performSearch(this.data.searchKeyword);
    }
  },

  changeSort(e) {
    const sortBy = e.currentTarget.dataset.sort;
    this.setData({ sortBy });
    
    if (this.data.searchResults.length > 0) {
      this.performSearch(this.data.searchKeyword);
    }
  },

  goToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/detail/detail?id=${id}`
    });
  },

  getDifficultyColor(difficulty) {
    const colors = {
      1: '#228B22', // 绿色 - 简单
      2: '#DAA520', // 金色 - 中等
      3: '#8B4513'  // 棕色 - 困难
    };
    return colors[difficulty] || '#999';
  },

  getDifficultyText(difficulty) {
    const texts = {
      1: '简单',
      2: '中等', 
      3: '困难'
    };
    return texts[difficulty] || '未知';
  },

  onShareAppMessage() {
    return {
      title: '古诗词搜索',
      path: '/pages/search/search'
    };
  }
})