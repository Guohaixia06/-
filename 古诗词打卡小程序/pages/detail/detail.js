// pages/detail/detail.js
const poemsData = require('../../data/poems.js')
const app = getApp()

Page({
  data: {
    poem: null,
    showPinyin: false,
    showNotes: false,
    isCompleted: false,
    showFullContent: false,
    userSettings: {},
    isPlaying: false,
    isPaused: false,
    speechSpeed: 1.0
  },

  // 语音合成实例
  speechCtx: null,

  onLoad(options) {
    const poemId = parseInt(options.id);
    const poem = poemsData.getPoemById(poemId);
    const isCompleted = app.globalData.userProgress.checkInHistory.includes(poemId);
    const userSettings = app.getUserSettings();

    this.setData({ 
      poem, 
      isCompleted,
      userSettings
    });

    // 初始化语音合成
    this.initSpeech();
  },

  onUnload() {
    // 页面卸载时清理语音资源
    this.stopReading();
  },

  // 初始化语音合成
  initSpeech() {
    // 微信小程序的语音合成初始化
    // 这里主要用于管理播放状态
    this.speechCtx = {
      stop: () => {
        this.setData({
          isPlaying: false,
          isPaused: false
        });
      }
    };
  },

  onShow() {
    // 检查当前诗词是否已完成
    if (this.data.poem) {
      const isCompleted = app.globalData.userProgress.checkInHistory.includes(this.data.poem.id);
      this.setData({ isCompleted });
    }
  },

  togglePinyin() {
    this.setData({
      showPinyin: !this.data.showPinyin
    });
  },

  toggleNotes() {
    this.setData({
      showNotes: !this.data.showNotes
    });
  },

  toggleFullContent() {
    this.setData({
      showFullContent: !this.data.showFullContent
    });
  },

  checkIn() {
    const { poem, isCompleted } = this.data;
    const today = app.getTodayDateString();
    const userProgress = app.globalData.userProgress;

    // 检查今日打卡数是否达到目标
    const todayCheckInCount = userProgress.checkInHistory.filter(id => {
      const checkInDate = userProgress.checkInDates[id];
      return checkInDate === today;
    }).length;

    if (todayCheckInCount >= userSettings.dailyGoal && !isCompleted) {
      wx.showModal({
        title: '打卡提示',
        content: `今日已达到每日打卡目标(${userSettings.dailyGoal}首)，确定要继续打卡吗？`,
        confirmText: '继续打卡',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            this.performCheckIn(poem.id);
          }
        }
      });
    } else {
      this.performCheckIn(poem.id);
    }
  },

  performCheckIn(poemId) {
    const success = app.checkInPoem(poemId);
    
    if (success) {
      const userProgress = app.globalData.userProgress;
      const today = app.getTodayDateString();
      const checkInDate = userProgress.checkInDates[poemId];
      
      // 更新数据
      this.setData({ 
        isCompleted: true,
        showFullContent: false
      });

      // 更新连续打卡天数
      const consecutiveDays = app.calculateConsecutiveDays();
      const totalCheckIns = userProgress.checkInHistory.length;
      const todayCheckIns = userProgress.checkInHistory.filter(id => 
        userProgress.checkInDates[id] === today
      ).length;

      // 显示打卡成功提示
      const message = `打卡成功！\n今日打卡：${todayCheckIns}首\n连续打卡：${consecutiveDays}天\n累计打卡：${totalCheckIns}首`;

      wx.showModal({
        title: '🎉 恭喜！',
        content: message,
        showCancel: false,
        confirmText: '继续学习',
        success: () => {
          // 更新首页的打卡状态
          const pages = getCurrentPages();
          if (pages.length > 1) {
            const prevPage = pages[pages.length - 2];
            if (prevPage.onShow) {
              prevPage.onShow();
            }
          }
        }
      });
    } else {
      wx.showToast({
        title: '今日已打卡',
        icon: 'none'
      });
    }
  },

  sharePoem() {
    const { poem } = this.data;
    const shareContent = `我在学习《${poem.title}》-${poem.author}\n${poem.content.split('\\n').slice(0, 2).join('\\n')}...\n\n一起来背诵古诗词吧！`;

    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
  },

  copyContent() {
    const { poem } = this.data;
    const content = `${poem.title}\n${poem.author}·${poem.dynasty}\n\n${poem.content}`;
    
    wx.setClipboardData({
      data: content,
      success: () => {
        wx.showToast({
          title: '已复制到剪贴板',
          icon: 'success'
        });
      }
    });
  },

  addToFavorites() {
    const { poem } = this.data;
    const userProgress = app.globalData.userProgress;

    if (!userProgress.favorites.includes(poem.id)) {
      userProgress.favorites.push(poem.id);
      app.saveUserProgress();
      wx.showToast({
        title: '已添加到收藏',
        icon: 'success'
      });
    } else {
      wx.showToast({
        title: '已收藏',
        icon: 'none'
      });
    }
  },

  onShareAppMessage() {
    const { poem } = this.data;
    return {
      title: `《${poem.title}》- ${poem.author}`,
      path: `/pages/detail/detail?id=${poem.id}`,
      imageUrl: '/assets/share-poem.png'
    };
  },

  onShareTimeline() {
    const { poem } = this.data;
    return {
      title: `我在学习《${poem.title}》- ${poem.author}`,
      imageUrl: '/assets/share-poem.png'
    };
  },

  // 开始朗读
  startReading() {
    const { poem, isPaused } = this.data;

    if (isPaused) {
      // 如果是暂停状态，则继续播放
      this.setData({
        isPlaying: true,
        isPaused: false
      });
      return;
    }

    // 构建朗读内容：标题 + 作者 + 诗词内容
    const speechText = `${poem.title}，${poem.author}。${poem.content.replace(/\n/g, '，')}`;

    // 使用微信小程序的语音合成功能
    wx.showToast({
      title: '正在朗读...',
      icon: 'loading',
      duration: 1000
    });

    this.setData({
      isPlaying: true,
      isPaused: false
    });

    // 模拟朗读过程（实际应用中可以使用微信的语音合成API）
    // 这里使用逐字显示的方式模拟朗读效果
    this.simulateReading(speechText);
  },

  // 模拟朗读效果
  simulateReading(text) {
    const lines = text.split('，');
    let currentLine = 0;

    const readNextLine = () => {
      if (currentLine >= lines.length || !this.data.isPlaying) {
        this.stopReading();
        return;
      }

      const line = lines[currentLine].trim();
      if (line) {
        // 计算每行的朗读时间（根据语速调整）
        const readingTime = (line.length * 300) / this.data.speechSpeed;

        // 显示当前朗读的行
        wx.showToast({
          title: line.substring(0, 10) + (line.length > 10 ? '...' : ''),
          icon: 'none',
          duration: Math.min(readingTime, 2000)
        });

        // 继续下一行
        setTimeout(() => {
          currentLine++;
          readNextLine();
        }, readingTime);
      } else {
        currentLine++;
        readNextLine();
      }
    };

    readNextLine();
  },

  // 暂停朗读
  pauseReading() {
    this.setData({
      isPlaying: false,
      isPaused: true
    });
    wx.showToast({
      title: '朗读已暂停',
      icon: 'none'
    });
  },

  // 停止朗读
  stopReading() {
    this.setData({
      isPlaying: false,
      isPaused: false
    });
    wx.showToast({
      title: '朗读已停止',
      icon: 'none'
    });
  },

  // 调整语速
  adjustSpeed() {
    const speeds = [0.5, 0.8, 1.0, 1.2, 1.5];
    const currentIndex = speeds.indexOf(this.data.speechSpeed);
    const nextIndex = (currentIndex + 1) % speeds.length;
    const newSpeed = speeds[nextIndex];

    this.setData({ speechSpeed: newSpeed });

    wx.showToast({
      title: `语速已设置为: ${newSpeed}x`,
      icon: 'success',
      duration: 1500
    });
  }
})