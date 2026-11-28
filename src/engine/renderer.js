// WebGL drawing of warp meshes. Each entity is drawn with its own texture and a
// world transform; the camera fits the world into the canvas.

const VS = `
attribute vec2 p; attribute vec2 uv;
uniform vec4 xf;   // entity x, y, scale, rotation (world units, radians)
uniform vec3 pose; // pose anchor x, y (local px), horizontal squash about the anchor
uniform vec3 cam;  // camera scale, offset x, offset y (canvas pixels)
uniform vec2 res;
varying vec2 v;
void main() {
  float c = cos(xf.w), n = sin(xf.w);
  vec2 q = (p - pose.xy) * vec2(pose.z, 1.0) * xf.z;
  vec2 s = (xf.xy + vec2(c * q.x - n * q.y, n * q.x + c * q.y)) * cam.x + cam.yz;
  v = uv;
  gl_Position = vec4(s.x / res.x * 2.0 - 1.0, 1.0 - s.y / res.y * 2.0, 0.0, 1.0);
}`;

const FS = `
precision mediump float;
varying vec2 v; uniform sampler2D tex; uniform float alpha;
void main() { gl_FragColor = texture2D(tex, v) * alpha; }`;

export class Renderer {
  constructor(canvas) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: true });
    if (!gl) throw new Error('WebGL is not available in this browser');
    this.gl = gl;
    this.canvas = canvas;

    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);

    this.aP = gl.getAttribLocation(prog, 'p');
    this.aUV = gl.getAttribLocation(prog, 'uv');
    this.uXf = gl.getUniformLocation(prog, 'xf');
    this.uPose = gl.getUniformLocation(prog, 'pose');
    this.uAlpha = gl.getUniformLocation(prog, 'alpha');
    this.uCam = gl.getUniformLocation(prog, 'cam');
    this.uRes = gl.getUniformLocation(prog, 'res');
    gl.enableVertexAttribArray(this.aP);
    gl.enableVertexAttribArray(this.aUV);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // textures are uploaded premultiplied
  }

  /** Upload an image/canvas and buffers for a mesh. Returns a handle for draw(). */
  prepare(source, mesh) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const uv = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uv);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.uv, gl.STATIC_DRAW);
    const idx = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
    const pos = gl.createBuffer();
    return { tex, uv, idx, pos, count: mesh.indices.length };
  }

  /** Match the drawing buffer to the canvas's on-screen size. */
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(this.canvas.clientWidth * dpr), h = Math.round(this.canvas.clientHeight * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return { w, h, dpr };
  }

  begin([r, g, b], cam) {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(r / 255, g / 255, b / 255, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3f(this.uCam, cam.scale, cam.x, cam.y);
    gl.uniform2f(this.uRes, this.canvas.width, this.canvas.height);
  }

  /** `t`: { x, y, scale, rotation, anchor: [x, y] local px, squash, alpha }. */
  draw(handle, mesh, t) {
    const gl = this.gl;
    gl.uniform4f(this.uXf, t.x, t.y, t.scale, t.rotation);
    gl.uniform3f(this.uPose, t.anchor[0], t.anchor[1], t.squash);
    gl.uniform1f(this.uAlpha, t.alpha);
    gl.bindTexture(gl.TEXTURE_2D, handle.tex);
    gl.bindBuffer(gl.ARRAY_BUFFER, handle.pos);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.pos, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(this.aP, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, handle.uv);
    gl.vertexAttribPointer(this.aUV, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, handle.idx);
    gl.drawElements(gl.TRIANGLES, handle.count, gl.UNSIGNED_SHORT, 0);
  }
}
