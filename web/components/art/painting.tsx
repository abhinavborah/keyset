"use client"
import { useEffect, useRef } from "react"

import { cn } from "@/lib/utils"

/* Public domain paintings. Sources and dates are in web/DESIGN.md. */
const paintings = {
  seaport: { file: "lorrain_seaport", w: 2000, h: 1323 },
  keys: { file: "perugino_keys", w: 1600, h: 960 },
  temeraire: { file: "turner_temeraire", w: 1600, h: 623 },
  wanderer: { file: "friedrich_wanderer", w: 1100, h: 1409 },
} as const

const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}"
// Only the water moves: two slow waves, strongest near the viewer, and a faint shimmer under the sun.
const FRAG = `precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 scale,offset;uniform float s;
void main(){vec2 u=v*scale+offset;
float m=smoothstep(.64,.70,u.y)*(1.-smoothstep(.80,.86,u.y))*smoothstep(.30,.42,u.x)*(1.-smoothstep(.80,.92,u.x));
float w=sin(u.y*230.-s*1.5+u.x*14.)*.6+sin(u.y*120.+s*.9-u.x*22.)*.4;
vec3 c=texture2D(t,u+vec2(w*.0022*m,w*.0009*m)).rgb;
float g=exp(-pow((u.x-.655)*9.,2.))*m;
gl_FragColor=vec4(c+vec3(1.,.72,.42)*g*(.05+.05*w),1.);}`

/** Draws the picture again on a canvas with moving water. Any failure leaves the still picture in place. */
function useLivingWater(img: React.RefObject<HTMLImageElement | null>, canvas: React.RefObject<HTMLCanvasElement | null>, on: boolean, y: number) {
  useEffect(() => {
    const im = img.current, cv = canvas.current
    if (!on || !im || !cv || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const gl = cv.getContext("webgl", { antialias: false, powerPreference: "low-power" })
    if (!gl) return
    let raf = 0, last = 0, visible = true, ready = false
    const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s }
    const prog = gl.createProgram()!
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.bindAttribLocation(prog, 0, "p")
    gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0)
    const at = (n: string) => gl.getUniformLocation(prog, n)
    const scale = at("scale"), offset = at("offset"), time = at("s")
    // The same crop as object-fit: cover with object-position 50% y.
    const size = () => {
      const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio, 1.5)
      if (!w || !h || !im.naturalWidth) return
      cv.width = w * d; cv.height = h * d
      gl.viewport(0, 0, cv.width, cv.height)
      const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), sx = w / (im.naturalWidth * k), sy = h / (im.naturalHeight * k)
      gl.uniform2f(scale, sx, sy); gl.uniform2f(offset, (1 - sx) / 2, (1 - sy) * y)
    }
    const frame = (t: number) => {
      raf = 0
      if (!visible) return
      if (t - last > 32) { last = t; gl.uniform1f(time, t / 1000); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); cv.style.opacity = "1" }
      raf = requestAnimationFrame(frame)
    }
    const start = () => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im)
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
      ready = true; size(); raf ||= requestAnimationFrame(frame)
    }
    const lost = (e: Event) => { e.preventDefault(); visible = false; cv.style.opacity = "0" }
    const ro = new ResizeObserver(() => { if (ready) size() })
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && ready) raf ||= requestAnimationFrame(frame) })
    ro.observe(cv); io.observe(cv)
    cv.addEventListener("webglcontextlost", lost)
    if (im.complete && im.naturalWidth) start(); else im.addEventListener("load", start, { once: true })
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); im.removeEventListener("load", start); cv.removeEventListener("webglcontextlost", lost) }
  }, [img, canvas, on, y])
}

/**
 * A painting that fills its box, with fine grain on top. Decorative unless alt is given.
 * y is the vertical crop, 0 for the top and 1 for the bottom. living moves the water of the seaport.
 */
export function Painting({ name, alt = "", y = 0.5, living = false, eager = false, motion, className }: { name: keyof typeof paintings; alt?: string; y?: number; living?: boolean; eager?: boolean; motion?: "drift" | "settle"; className?: string }) {
  const img = useRef<HTMLImageElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const p = paintings[name]
  useLivingWater(img, canvas, living, y)
  return (
    <div className={cn("grain relative overflow-hidden", className)}>
      <picture>
        <source media="(max-width: 640px)" srcSet={`/paintings/${p.file}_sm.webp`} />
        <img ref={img} src={`/paintings/${p.file}.webp`} width={p.w} height={p.h} alt={alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" className={cn("absolute inset-0 size-full object-cover", motion)} style={{ objectPosition: `50% ${y * 100}%` }} />
      </picture>
      {living && <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full opacity-0 transition-opacity duration-700" />}
    </div>
  )
}
