class WebSocketService {
  constructor() {
    this.ws = null
    this.isConnected = false
    this.callbacks = []
    this.reconnectInterval = 5000
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
  }
  
  // 连接WebSocket服务器
  connect(url = 'ws://localhost:8080') {
    try {
      this.ws = new WebSocket(url)
      
      this.ws.onopen = () => {
        console.log('WebSocket连接成功')
        this.isConnected = true
        this.reconnectAttempts = 0
      }
      
      this.ws.onmessage = (event) => {
        const data = JSON.parse(event.data)
        this.handleMessage(data)
      }
      
      this.ws.onerror = (error) => {
        console.error('WebSocket错误:', error)
      }
      
      this.ws.onclose = () => {
        console.log('WebSocket连接关闭')
        this.isConnected = false
        this.attemptReconnect()
      }
      
    } catch (error) {
      console.error('WebSocket连接失败:', error)
      this.attemptReconnect()
    }
  }
  
  // 尝试重新连接
  attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      setTimeout(() => {
        console.log(`尝试重新连接... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`)
        this.connect()
      }, this.reconnectInterval)
    }
  }
  
  // 发送消息
  send(message) {
    if (this.isConnected && this.ws) {
      try {
        this.ws.send(JSON.stringify(message))
        return true
      } catch (error) {
        console.error('WebSocket发送失败:', error)
        return false
      }
    }
    return false
  }
  
  // 处理消息
  handleMessage(data) {
    this.callbacks.forEach(callback => {
      callback(data)
    })
  }
  
  // 订阅消息
  subscribe(callback) {
    this.callbacks.push(callback)
  }
  
  // 取消订阅
  unsubscribe(callback) {
    this.callbacks = this.callbacks.filter(cb => cb !== callback)
  }
  
  // 关闭连接
  close() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
      this.isConnected = false
    }
  }
}

// 创建单例实例
const webSocketService = new WebSocketService()

export default webSocketService