const state = {
  // 编辑器内容
  content: '',
  // 历史记录
  history: [],
  historyIndex: -1,
  maxHistory: 50,
  // 在线用户
  onlineUsers: [],
  // 当前用户
  currentUser: null,
  // 冲突解决策略
  conflictStrategy: 'last-write-wins',
  // 性能优化配置
  performance: {
    debounceTime: 300,
    batchSize: 100,
    lazyLoad: true
  }
}

const mutations = {
  // 设置编辑器内容
  SET_CONTENT: (state, content) => {
    state.content = content
  },
  
  // 保存历史记录
  SAVE_HISTORY: (state, content) => {
    // 移除当前索引之后的历史记录
    if (state.historyIndex < state.history.length - 1) {
      state.history = state.history.slice(0, state.historyIndex + 1)
    }
    
    // 保存当前状态
    const historyItem = {
      content,
      timestamp: Date.now()
    }
    state.history.push(historyItem)
    
    // 限制历史记录数量
    if (state.history.length > state.maxHistory) {
      state.history.shift()
    } else {
      state.historyIndex++
    }
  },
  
  // 撤销
  UNDO: (state) => {
    if (state.historyIndex > 0) {
      state.historyIndex--
      state.content = state.history[state.historyIndex].content
    }
  },
  
  // 重做
  REDO: (state) => {
    if (state.historyIndex < state.history.length - 1) {
      state.historyIndex++
      state.content = state.history[state.historyIndex].content
    }
  },
  
  // 设置当前用户
  SET_CURRENT_USER: (state, user) => {
    state.currentUser = user
  },
  
  // 添加在线用户
  ADD_ONLINE_USER: (state, user) => {
    if (!state.onlineUsers.find(u => u.id === user.id)) {
      state.onlineUsers.push(user)
    }
  },
  
  // 移除在线用户
  REMOVE_ONLINE_USER: (state, userId) => {
    state.onlineUsers = state.onlineUsers.filter(u => u.id !== userId)
  },
  
  // 处理远程修改
  HANDLE_REMOTE_CHANGE: (state, data) => {
    // 根据冲突策略处理
    if (state.conflictStrategy === 'last-write-wins') {
      // 简单的最后写入者获胜策略
      state.content = data.content
    } else {
      // 更复杂的合并策略
      // 这里可以实现内容合并逻辑
      state.content = data.content
    }
  }
}

const actions = {
  // 设置内容
  setContent({ commit }, content) {
    commit('SET_CONTENT', content)
  },
  
  // 保存历史记录
  saveHistory({ commit }, content) {
    commit('SAVE_HISTORY', content)
  },
  
  // 撤销
  undo({ commit }) {
    commit('UNDO')
  },
  
  // 重做
  redo({ commit }) {
    commit('REDO')
  },
  
  // 初始化用户
  initUser({ commit }) {
    const user = {
      id: Date.now() + Math.random().toString(36).substr(2, 9),
      name: '用户' + Math.floor(Math.random() * 1000),
      color: '#' + Math.floor(Math.random()*16777215).toString(16),
      avatar: ''
    }
    commit('SET_CURRENT_USER', user)
    return user
  },
  
  // 处理远程修改
  handleRemoteChange({ commit }, data) {
    commit('HANDLE_REMOTE_CHANGE', data)
  },
  
  // 广播修改
  broadcastChange({ state }, data) {
    // 这里应该是WebSocket发送逻辑
    console.log('广播修改:', data)
  }
}

export default {
  namespaced: true,
  state,
  mutations,
  actions
}