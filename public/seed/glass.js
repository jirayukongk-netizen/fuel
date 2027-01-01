// The bubbles' glass, drawn with WebGL: each one bends the light behind it, catches a lamp from above and wobbles.
// GLASS(canvas) gives { draw, photo, forget }, or null where WebGL isn't there; the page then shows plain round bubbles.
(function () {
  var VERT = "attribute vec2 a;uniform vec2 C,S;uniform float R;varying vec2 p;void main(){p=a*1.55;vec2 q=(C+p*R)/S*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}";
  var FRAG = [
    "precision highp float;varying vec2 p;",
    "uniform vec2 q2,q3,O,V;uniform vec3 c;uniform float R,t,s,a,w,px,im;uniform sampler2D tex;uniform vec3 G[4],K[4];",
    // the page's own night sky and glows, so what is seen through the glass is what is really behind it
    "vec3 sky(vec2 z){vec3 o=vec3(.043,.043,.102);for(int i=0;i<4;i++){float k=max(0.,1.-distance(z,G[i].xy)/G[i].z);o=mix(o,K[i],.5*k*k);}return o;}",
    "void main(){",
    " float d=length(p);vec2 e=p/max(d,1e-4);vec2 e2=vec2(e.x*e.x-e.y*e.y,2.*e.x*e.y),e3=vec2(e2.x*e.x-e2.y*e.y,e2.y*e.x+e2.x*e.y);",
    " float rr=1.+dot(q2,e2)+dot(q3,e3),u=d/rr;",
    " float dr=2.*(q2.y*e2.x-q2.x*e2.y)+3.*(q3.y*e3.x-q3.x*e3.y);", // how the edge leans where it's pushed in
    " vec2 f=normalize(e-vec2(-e.y,e.x)*dr/rr);",
    " vec2 z=O+p*R;vec3 L=normalize(vec3(V.x*.28-O.x,-V.y*.12-O.y,V.y*.62));vec2 l=normalize(L.xy);",
    " float m=1.-smoothstep(1.-2.*px,1.,u);",
    " float v=min(u,.999),k=pow(v,3.4)*.985;",
    " vec2 b=f*k+f*sin(v*13.-t*11.)*w*.16*v+vec2(sin(p.y*3.1+t*.9+s),cos(p.x*2.7-t*.8+s))*.018;", // ripples run through it after a bump
    " float bb=min(dot(b,b),.97);b*=sqrt(bb/max(dot(b,b),1e-5));vec3 n=vec3(b,sqrt(1.-bb));",
    // through the glass, each colour bent a little differently
    " vec2 h=n.xy*R;vec3 g=vec3(sky(z-h*2.1).r,sky(z-h*2.5).g,sky(z-h*2.9).b);",
    " g=g*1.25+c*(.05+.3*k*k);",
    " if(im>.5){vec2 i=.5+(p/rr-n.xy*.34)*.56;vec2 j=n.xy*.02;vec3 y=vec3(texture2D(tex,i+j).r,texture2D(tex,i).g,texture2D(tex,i-j).b);g=mix(y*.72,g,.5*k);}",
    // what it reflects: a soft square lamp, a dimmer one below, and light gathered on the far side
    " vec3 r=vec3(2.*n.z*n.xy,2.*n.z*n.z-1.);vec3 X=normalize(vec3(L.z,0.,-L.x)),Y=cross(L,X);vec2 q=vec2(dot(r,X),dot(r,Y));",
    " float lamp=(1.-smoothstep(.30,.42,abs(q.x)))*(1.-smoothstep(.17,.27,abs(q.y)))*step(0.,dot(r,L));",
    " float fr=pow(1.-n.z,1.6),side=dot(f,l);",
    " float low=smoothstep(.55,1.,-side)*smoothstep(.62,.90,u)*(1.-smoothstep(.90,1.,u));",
    " float rim=smoothstep(.90,.975,u)*(.22+.78*pow(abs(side),1.6));",
    " vec3 film=.5+.5*cos(6.283*(vec3(0.,.33,.67)+k*1.5+.16*side+.05*sin(t*.6+s)));",
    " vec3 hi=vec3(.95,.98,1.)*lamp*.78+mix(c,vec3(1.),.45)*low*.62+mix(vec3(1.),film,.35)*rim*.62+film*fr*.16+c*fr*.16;",
    " hi+=vec3(1.)*.9*pow(max(0.,dot(r,normalize(vec3(-L.xy*.9,L.z)))),90.)*.5;",
    " float A=im>.5?.94:mix(.20,.86,smoothstep(.25,1.,u));",
    " vec3 o=(g*A+hi)*m;float al=min(1.,A+max(hi.r,max(hi.g,hi.b))*.7)*m;",
    // the light it lets through falls beside it, away from the lamp
    " float out_=max(0.,1.-(u-1.)/.5)*(1.-m);out_*=out_;float ca=out_*(.05+.3*smoothstep(.1,1.,-side));o+=c*ca;al+=ca*.35;",
    " gl_FragColor=vec4(o,al)*a;}"
  ].join("\n");
  window.GLASS = function (cv) {
    var gl, U, pics = {}, dead = false;
    function init() {
      gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) { window.GLASS.why = "no WebGL"; return false; }
      var pr = gl.createProgram(), ok = [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].every(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn("glass", window.GLASS.why = gl.getShaderInfoLog(s) || "shader"); return false; } gl.attachShader(pr, s); return true; });
      if (!ok) return false; gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn("glass", window.GLASS.why = gl.getProgramInfoLog(pr) || "link"); return false; } gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); var a = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      U = {}; "C S R q2 q3 O V c t s a w px im tex G K".split(" ").forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(U.tex, 0);
      Object.keys(pics).forEach(function (k) { pics[k].tex = null; }); return true;
    }
    if (!init()) return null;
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); dead = true; });
    cv.addEventListener("webglcontextrestored", function () { dead = !init(); });
    function texture(p) {
      if (p.tex) return p.tex; p.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.cv);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); }); return p.tex;
    }
    return {
      // v: { w, h: the canvas in page pixels, dpr, t: seconds, x, y: where the canvas starts on the screen, W, H: the screen, glows: [x, y, radius, r, g, b] * 4 }
      draw: function (list, v) {
        if (dead || gl.isContextLost()) return; var pw = Math.round(v.w * v.dpr), ph = Math.round(v.h * v.dpr); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
        gl.viewport(0, 0, pw, ph); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(U.S, v.w, v.h); gl.uniform2f(U.V, v.W, v.H); gl.uniform1f(U.t, v.t); var g = [], k = []; v.glows.forEach(function (x) { g.push(x[0], x[1], x[2]); k.push(x[3], x[4], x[5]); }); gl.uniform3fv(U.G, g); gl.uniform3fv(U.K, k);
        list.forEach(function (b) {
          if (b.y + b.r * 1.6 < 0 || b.y - b.r * 1.6 > v.h) return; var p = pics[b.id];
          gl.uniform2f(U.C, b.x, b.y); gl.uniform2f(U.O, b.x + v.x, b.y + v.y); gl.uniform1f(U.R, b.r); gl.uniform1f(U.px, 1 / (b.r * v.dpr)); gl.uniform2f(U.q2, b.q[0], b.q[1]); gl.uniform2f(U.q3, b.q[2], b.q[3]);
          gl.uniform3f(U.c, b.c[0], b.c[1], b.c[2]); gl.uniform1f(U.s, b.seed); gl.uniform1f(U.w, b.stir); gl.uniform1f(U.a, b.a); gl.uniform1f(U.im, p ? 1 : 0); if (p) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture(p)); }
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
      },
      photo: function (id, img) { var c = document.createElement("canvas"), n = c.width = c.height = 256, w = img.naturalWidth || 300, h = img.naturalHeight || 300, k = Math.max(n / w, n / h); c.getContext("2d").drawImage(img, (n - w * k) / 2, (n - h * k) / 2, w * k, h * k); this.forget(id); pics[id] = { cv: c, tex: null }; },
      forget: function (id) { if (pics[id]) { if (pics[id].tex && !dead) gl.deleteTexture(pics[id].tex); delete pics[id]; } }
    };
  };
})();
