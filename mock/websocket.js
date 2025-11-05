/**
 * WebSocket模拟服务器
 * 用于测试实时协作功能
 */
class MockWebSocketServer {
  constructor() {
    this.clients = new Set()
    this.messages = []
    this.maxMessages = 100
  }
  
  /**
   * 连接客户端
   * @param {Object} client - 客户端对象
   */
  connect(client) {
    this.clients.add(client)
    console.log('客户端连接:', client.id)
    
    // 发送历史消息
    this.messages.forEach(message => {
      client.send(message)
    })
    
    // 发送在线用户列表
    this.sendOnlineUsers(client)
  }
  
  /**
   * 断开客户端连接
   * @param {Object} client - 客户端对象
   */
  disconnect(client) {
    this.clients.delete(client)
    console.log('客户端断开:', client.id)
    
    // 通知其他客户端
    this.broadcast({
      type: 'user_disconnected',
      userId: client.id,
      timestamp: Date.now()
    })
  }
  
  /**
   * 发送消息
   * @param {Object} message - 消息内容
   */
  send(message) {
    // 保存消息
    this.messages.push(message)
    if (this.messages.length > this.maxMessages) {
      this.messages.shift()
    }
    
    // 广播消息
    this.broadcast(message)
  }
  
  /**
   * 广播消息
   * @param {Object} message - 消息内容
   */
  broadcast(message) {
    const messageStr = JSON.stringify(message)
    this.clients.forEach(client => {
      try {
        client.send(messageStr)
      } catch (e) {
        console.error('发送消息失败:', e)
        this.disconnect(client)
      }
    })
  }
  
  /**
   * 发送在线用户列表
   * @param {Object} client - 客户端对象
   */
  sendOnlineUsers(client) {
    const onlineUsers = Array.from(this.clients).map(c => ({
      id: c.id,
      name: c.name,
      color: c.color
    }))
    
    client.send(JSON.stringify({
      type: 'online_users',
      users: onlineUsers,
      timestamp: Date.now()
    }))
  }
  
  /**
   * 获取在线用户数量
   */
  getOnlineUserCount() {
    return this.clients.size
  }
}

// 创建单例实例
const mockWebSocketServer = new MockWebSocketServer()

export default mockWebSocketServer