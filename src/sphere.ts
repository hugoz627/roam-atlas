import type { View } from './atlas'

const rad = Math.PI / 180
type Vec3 = [number, number, number]
type Direction = Pick<View, 'yaw' | 'pitch'>

function direction({ yaw, pitch }: Direction): Vec3 {
  const y = yaw * rad
  const p = pitch * rad
  return [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]
}

function dot(a: Vec3, b: Vec3) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

// 射线反投影与热点正投影共享同一组基向量，避免缩放、俯仰后标注漂移。
export function camera(view: View, width: number, height: number) {
  const forward = direction(view)
  const right = direction({ yaw: view.yaw + 90, pitch: 0 })
  const up = direction({ yaw: view.yaw, pitch: view.pitch + 90 })
  // 超宽窗口限制水平视角，避免边缘形变过大。
  const focal = Math.max(height / (2 * Math.tan(view.fov * rad / 2)), width / (2 * Math.tan(60 * rad)))
  return {
    matrix: [...right, ...up, ...forward],
    scale: [width / (2 * focal), height / (2 * focal)],
    project(spot: Direction) {
      const ray = direction(spot)
      const depth = dot(ray, forward)
      if (depth <= 0) return null
      const x = width / 2 + focal * dot(ray, right) / depth
      const y = height / 2 - focal * dot(ray, up) / depth
      return { x, y }
    },
  }
}

const vertex = `#version 300 es
out vec2 screen;
void main() {
  screen = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(screen, 0.0, 1.0);
}`

const fragment = `#version 300 es
precision highp float;
in vec2 screen;
uniform sampler2D panorama;
uniform mat3 basis;
uniform vec2 scale;
out vec4 color;
const float pi = 3.14159265359;

void main() {
  vec3 ray = normalize(basis * vec3(screen * scale, 1.0));
  vec2 uv = vec2(0.5 + atan(ray.x, ray.z) / (2.0 * pi),
                 0.5 - asin(clamp(ray.y, -1.0, 1.0)) / pi);
  // 消除全景左右接缝对纹理采样梯度的干扰。
  vec2 dx = dFdx(uv);
  vec2 dy = dFdy(uv);
  dx.x -= round(dx.x);
  dy.x -= round(dy.x);
  color = textureGrad(panorama, uv, dx, dy);
}`

export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false })
  if (!gl) throw new Error('WebGL 2 unavailable')
  const program = gl.createProgram()!
  for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind)!
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader)!)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)!)
  gl.useProgram(program)
  const basis = gl.getUniformLocation(program, 'basis')
  const scale = gl.getUniformLocation(program, 'scale')
  let texture: WebGLTexture | null = null

  return {
    async load(id: string, signal: AbortSignal) {
      const response = await fetch(`/scenes/${id}.webp`, { signal })
      if (!response.ok) throw new Error(`Image returned HTTP ${response.status}`)
      const blob = await response.blob()
      // 移动设备换景时会短暂同时持有两张纹理，限制峰值显存。
      const max = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), matchMedia('(pointer: coarse)').matches ? 4096 : 6144)
      const bitmap = await createImageBitmap(blob, max < 6144 ? { resizeWidth: max, resizeHeight: max / 2 } : {})
      try {
        signal.throwIfAborted()
        if (bitmap.width !== bitmap.height * 2) throw new Error('Invalid panorama dimensions')
        const next = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, next)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap)
        gl.generateMipmap(gl.TEXTURE_2D)
        if (!next || gl.getError() !== gl.NO_ERROR) {
          gl.deleteTexture(next)
          gl.bindTexture(gl.TEXTURE_2D, texture)
          throw new Error('Texture upload failed')
        }
        gl.deleteTexture(texture)
        texture = next
      } finally {
        bitmap.close()
      }
    },
    draw(frame: ReturnType<typeof camera>) {
      if (!texture) return
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniformMatrix3fv(basis, false, frame.matrix)
      gl.uniform2fv(scale, frame.scale)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
