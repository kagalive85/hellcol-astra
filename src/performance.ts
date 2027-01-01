import type * as T from 'three'
/** Choose a conservative starting budget on machines without accelerated WebGL. */
export function softwareRenderer(renderer: T.WebGLRenderer) {
  const context = renderer.getContext()
  const info = context.getExtension('WEBGL_debug_renderer_info')
  return (
    !!info &&
    /swiftshader|llvmpipe|software|softpipe/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL))
  )
}
export let economy = false
export function selectDetail(software: boolean) {
  economy = software
}
