export default {
  bind(el, binding) {
    el.addEventListener('click', (e) => {
      const ripple = document.createElement('span')
      const rect = el.getBoundingClientRect()
      const size = Math.max(rect.width, rect.height)
      const x = e.clientX - rect.left - size / 2
      const y = e.clientY - rect.top - size / 2
      
      ripple.style.cssText = `
        position: absolute;
        border-radius: 50%;
        background: rgba(0, 0, 0, 0.3);
        width: ${size}px;
        height: ${size}px;
        left: ${x}px;
        top: ${y}px;
        pointer-events: none;
        animation: ripple 0.6s linear;
      `
      
      // 创建动画样式
      const style = document.createElement('style')
      style.textContent = `
        @keyframes ripple {
          0% {
            transform: scale(0);
            opacity: 1;
          }
          100% {
            transform: scale(4);
            opacity: 0;
          }
        }
      `
      document.head.appendChild(style)
      
      el.style.position = 'relative'
      el.style.overflow = 'hidden'
      el.appendChild(ripple)
      
      setTimeout(() => {
        ripple.remove()
        style.remove()
      }, 600)
    })
  }
}