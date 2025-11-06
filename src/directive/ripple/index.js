import ripple from './ripple'

export default {
  install(Vue) {
    Vue.directive('ripple', ripple)
  }
}