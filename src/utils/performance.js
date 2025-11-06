/**
 * 性能优化工具类
 * 用于处理大文本编辑的性能问题
 */
class PerformanceOptimizer {
  constructor() {
    this.debounceMap = new Map()
    this.throttleMap = new Map()
    this.batchQueue = []
    this.batchTimer = null
    this.batchSize = 100
    this.batchInterval = 100
  }
  
  /**
   * 防抖函数
   * @param {Function} func - 要执行的函数
   * @param {number} delay - 延迟时间
   * @param {string} key - 唯一标识
   */
  debounce(func, delay, key) {
    if (this.debounceMap.has(key)) {
      clearTimeout(this.debounceMap.get(key))
    }
    
    const timer = setTimeout(() => {
      func()
      this.debounceMap.delete(key)
    }, delay)
    
    this.debounceMap.set(key, timer)
  }
  
  /**
   * 节流函数
   * @param {Function} func - 要执行的函数
   * @param {number} limit - 限制时间
   * @param {string} key - 唯一标识
   */
  throttle(func, limit, key) {
    if (!this.throttleMap.has(key)) {
      this.throttleMap.set(key, Date.now())
      func()
    } else {
      const lastCall = this.throttleMap.get(key)
      if (Date.now() - lastCall >= limit) {
        func()
        this.throttleMap.set(key, Date.now())
      }
    }
  }
  
  /**
   * 批量处理函数
   * @param {Function} func - 要执行的函数
   * @param {*} data - 要处理的数据
   */
  batchProcess(func, data) {
    this.batchQueue.push({ func, data })
    
    if (this.batchQueue.length >= this.batchSize) {
      this.processBatch()
    } else if (!this.batchTimer) {
      this.batchTimer = setTimeout(() => {
        this.processBatch()
      }, this.batchInterval)
    }
  }
  
  /**
   * 执行批量处理
   */
  processBatch() {
    if (this.batchQueue.length === 0) return
    
    const batch = [...this.batchQueue]
    this.batchQueue = []
    this.batchTimer = null
    
    // 执行批量处理
    batch.forEach(item => {
      item.func(item.data)
    })
  }
  
  /**
   * 懒加载函数
   * @param {Element} element - 要懒加载的元素
   * @param {Function} callback - 回调函数
   */
  lazyLoad(element, callback) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          callback()
          observer.unobserve(element)
        }
      })
    })
    
    observer.observe(element)
    return observer
  }
  
  /**
   * 虚拟滚动处理
   * @param {Object} options - 配置选项
   */
  virtualScroll(options) {
    const { container, itemHeight, totalItems, renderItem } = options
    
    const visibleHeight = container.clientHeight
    const visibleItems = Math.ceil(visibleHeight / itemHeight)
    const buffer = 5
    const totalVisibleItems = visibleItems + buffer * 2
    
    let scrollTop = 0
    let startIndex = 0
    let endIndex = totalVisibleItems
    
    const updateVisibleItems = () => {
      scrollTop = container.scrollTop
      startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer)
      endIndex = Math.min(totalItems, startIndex + totalVisibleItems)
      
      // 渲染可见区域的内容
      const fragment = document.createDocumentFragment()
      for (let i = startIndex; i < endIndex; i++) {
        const item = renderItem(i)
        item.style.position = 'absolute'
        item.style.top = `${i * itemHeight}px`
        item.style.width = '100%'
        fragment.appendChild(item)
      }
      
      container.innerHTML = ''
      container.appendChild(fragment)
      
      // 设置容器高度
      container.style.height = `${totalItems * itemHeight}px`
    }
    
    container.addEventListener('scroll', updateVisibleItems)
    updateVisibleItems()
    
    return () => {
      container.removeEventListener('scroll', updateVisibleItems)
    }
  }
  
  /**
   * 清理所有定时器和观察者
   */
  cleanup() {
    // 清理防抖定时器
    this.debounceMap.forEach(timer => clearTimeout(timer))
    this.debounceMap.clear()
    
    // 清理节流定时器
    this.throttleMap.clear()
    
    // 清理批量处理定时器
    if (this.batchTimer) {
      clearTimeout(this.batchTimer)
      this.batchTimer = null
    }
    this.batchQueue = []
  }
}

// 创建单例实例
const performanceOptimizer = new PerformanceOptimizer()

export default performanceOptimizer