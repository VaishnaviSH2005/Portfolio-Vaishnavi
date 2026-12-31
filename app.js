(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = v => Math.min(1, Math.max(0, v));
  const make = (tag, attrs = {}, parent) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    parent?.append(el);
    return el;
  };

  /* ---------- magnetic buttons ---------- */
  if (!calm && matchMedia('(pointer:fine)').matches) {
    $$('.magnet').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${(e.clientX - r.x - r.width / 2) * .15}px ${(e.clientY - r.y - r.height / 2) * .3}px`;
      });
      b.addEventListener('pointerleave', () => b.style.translate = '');
    });
  }

  /* ---------- hero centrepiece: a liquid 3D form that follows the pointer ---------- */
  const orb = $('#orb'), photo = $('#photo'), canvas = $('#blob');
  const usePhoto = () => { orb.classList.add('has-photo'); canvas.remove(); };
  const dropPhoto = () => { photo.remove(); liquid(); };
  if (photo.complete) photo.naturalWidth ? usePhoto() : dropPhoto();
  else { photo.addEventListener('load', usePhoto); photo.addEventListener('error', dropPhoto); }

  function liquid() {
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true });
    if (!gl) return orb.classList.add('flat');
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision highp float;
      uniform vec2 res, m; uniform float t;
      float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
      float map(vec3 p){
        float d=length(p)-.82+.045*sin(4.*p.x+t)*sin(4.*p.y+t*1.3)*sin(4.*p.z);
        d=smin(d,length(p-vec3(sin(t*.7)*.95,cos(t*.9)*.6,.2))-.34,.45);
        d=smin(d,length(p-vec3(cos(t*.5)*-.9,sin(t*.8)*-.75,0.))-.28,.45);
        d=smin(d,length(p-vec3(m*1.15,.5))-.24,.5);
        return d;
      }
      void main(){
        vec2 uv=(gl_FragCoord.xy*2.-res)/res.y;
        vec3 ro=vec3(0.,0.,3.6), rd=normalize(vec3(uv*.42,-1.));
        float b=dot(ro,rd); if(b*b-dot(ro,ro)+3.2<0.){gl_FragColor=vec4(0.);return;}
        float s=-b-1.8, d=1.;
        for(int i=0;i<48;i++){d=map(ro+rd*s);if(d<.002||s>6.)break;s+=d;}
        if(d>.01){gl_FragColor=vec4(0.);return;}
        vec3 p=ro+rd*s; vec2 e=vec2(.002,0.);
        vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
        vec3 r=reflect(rd,n);
        float f=pow(1.-max(dot(n,-rd),0.),2.5);
        vec3 col=.5+.5*cos(6.2831*(vec3(.02,.35,.62)+.28*(n.x+n.y)+.12*sin(t*.4)+f*.35));
        col=mix(vec3(.07,.02,.13),col,.3+.7*max(dot(n,normalize(vec3(-.5,.7,.6))),0.));
        col+=vec3(.75,.1,.66)*f*.8;
        col+=vec3(1.)*pow(max(dot(r,normalize(vec3(-.4,.6,.8))),0.),40.);
        col+=vec3(1.,.5,.2)*pow(max(dot(r,normalize(vec3(.8,-.3,.5))),0.),14.)*.6;
        gl_FragColor=vec4(col,1.);
      }`;
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return orb.classList.add('flat');
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const [ures, um, ut] = ['res', 'm', 't'].map(n => gl.getUniformLocation(prog, n));
    let mx = 0, my = 0, x = 0, y = 0, visible = true;
    addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      mx = Math.max(-1, Math.min(1, (e.clientX - r.x - r.width / 2) / r.width));
      my = Math.max(-1, Math.min(1, (r.y + r.height / 2 - e.clientY) / r.height));
    }, { passive: true });
    new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(canvas);
    const draw = now => {
      if (visible && !document.body.classList.contains('loading')) {
        const size = Math.round(Math.min(canvas.clientWidth * Math.min(devicePixelRatio, 1.25), 600));
        if (canvas.width !== size) { canvas.width = canvas.height = size; gl.viewport(0, 0, size, size); }
        x += (mx - x) * .06; y += (my - y) * .06;
        gl.uniform2f(ures, size, size); gl.uniform2f(um, x, y); gl.uniform1f(ut, calm ? 1 : now / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (!calm || document.body.classList.contains('loading')) requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  /* ---------- about: words ink in ---------- */
  const ink = $('#ink');
  ink.innerHTML = ink.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
  const words = $$('span', ink);

  /* ---------- vector search ---------- */
  const notes = [
    ['Attendance is marked by QR code', 130, 110], ['Leave requests go to the class teacher', 95, 175], ['Absentees get a notification', 180, 165],
    ['Exam timetable for this term', 390, 95], ['Marks are published after review', 440, 165], ['Unit test syllabus', 350, 150],
    ['Cash flow dipped this week', 250, 320], ['Invoice is overdue', 330, 290], ['Risk alert on the dashboard', 190, 290]
  ];
  const asks = [[140, 150], [385, 130], [255, 290]];
  const space = $('#space');
  for (let i = 0; i < 90; i++) make('circle', { cx: (i * 137.5) % 500 + 10, cy: (i * 89.3) % 380 + 10, r: 1.6 }, space);
  const lines = make('g', {}, space);
  const dots = notes.map(([, x, y]) => make('circle', { cx: x, cy: y, r: 6 }, space));
  const q = make('circle', { class: 'q', r: 11 }, space);
  function ask(k) {
    const [x, y] = asks[k];
    q.style.cx = x + 'px'; q.style.cy = y + 'px';
    q.setAttribute('cx', x); q.setAttribute('cy', y);
    const top = notes.map(([t, a, b], i) => ({ t, i, a, b, d: Math.hypot(a - x, b - y) })).sort((m, z) => m.d - z.d).slice(0, 3);
    dots.forEach((d, i) => { const near = top.some(m => m.i === i); d.classList.toggle('near', near); d.setAttribute('r', near ? 9 : 6); });
    lines.replaceChildren();
    top.forEach(m => make('line', { x1: x, y1: y, x2: m.a, y2: m.b, pathLength: 1 }, lines));
    $('#matches').innerHTML = top.map((m, i) => `<li style="animation-delay:${i * 90}ms"><span>${m.t}</span><b>${(1 - m.d / 300).toFixed(2)}</b></li>`).join('');
    $$('.queries button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q === k));
  }
  $$('.queries button').forEach(b => b.onclick = () => ask(+b.dataset.q));
  ask(0);

  /* ---------- ERP ---------- */
  const qr = $('#qr');
  const finder = (x, y) => [[0, 0], [14, 0], [0, 14]].map(([ox, oy]) => {
    const dx = x - ox, dy = y - oy;
    if (dx < -1 || dy < -1 || dx > 7 || dy > 7) return null;
    if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return false;
    return dx % 6 === 0 || dy % 6 === 0 || (dx > 1 && dx < 5 && dy > 1 && dy < 5);
  }).find(v => v !== null);
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
    const f = finder(x, y);
    const on = f ?? ((x * 7 + y * 13 + x * y * 3) % 11 < 5);
    qr.append(document.createElement(on ? 'b' : 'span'));
  }
  const seats = $('#seats');
  for (let i = 0; i < 40; i++) seats.append(document.createElement('i'));
  const seat = $$('i', seats), phone = $('.phone'), status = $('#scanStatus'), scanBtn = $('#scanBtn');
  let timers = [];
  function scan() {
    timers.forEach(clearTimeout); timers = [];
    seat.forEach(s => s.classList.remove('in'));
    $('#present').textContent = 0;
    phone.classList.remove('done', 'scanning'); void phone.offsetWidth;
    phone.classList.add('scanning');
    status.textContent = 'Scanning';
    scanBtn.disabled = true;
    const order = [...Array(40).keys()].filter(i => i !== 13 && i !== 31).sort((a, b) => (a * 17) % 41 - (b * 17) % 41);
    timers.push(setTimeout(() => {
      phone.classList.replace('scanning', 'done');
      status.textContent = 'Attendance marked';
      scanBtn.disabled = false; scanBtn.textContent = 'Scan again';
      order.forEach((s, k) => timers.push(setTimeout(() => { seat[s].classList.add('in'); $('#present').textContent = k + 1; }, calm ? 0 : k * 35)));
    }, calm ? 0 : 1600));
  }
  scanBtn.onclick = scan;
  $$('.roles button').forEach(b => b.onclick = () => {
    $$('.roles button').forEach(o => o.setAttribute('aria-pressed', o === b));
    $$('.modules li').forEach(li => li.classList.toggle('locked', !li.dataset.for.split(' ').includes(b.dataset.role)));
    scanBtn.hidden = b.dataset.role === 'student';
    if (b.dataset.role === 'student') status.textContent = 'Students can’t mark attendance';
    else status.textContent = phone.classList.contains('done') ? 'Attendance marked' : 'Ready to scan';
  });

  /* ---------- cash flow ---------- */
  const flow = [22, 27, 19, 31, 25, 28, 17, 24, 30, -38, 21, 26, 33, 29, 6, 23, 27, 74, 20, 25, 18, -9, 28, 32];
  const median = a => { const s = [...a].sort((x, y) => x - y); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };
  const med = median(flow), mad = median(flow.map(v => Math.abs(v - med)));
  const chart = $('#chart'), px = i => 10 + i * (980 / (flow.length - 1)), py = v => 250 - v * 2.8;
  make('line', { class: 'zero', x1: 0, x2: 1000, y1: py(0), y2: py(0) }, chart);
  make('path', { class: 'line', pathLength: 1, d: flow.map((v, i) => `${i ? 'L' : 'M'}${px(i)} ${py(v)}`).join('') }, chart);
  const flags = make('g', {}, chart);
  const cursor = make('circle', { class: 'cursor', r: 0, cx: 0, cy: 0 }, chart);
  let odd = [];
  function judge() {
    const limit = 8 - $('#sens').value * .65;
    odd = flow.map((v, i) => Math.abs(v - med) / mad > limit ? i : -1).filter(i => i >= 0);
    const drops = odd.filter(i => flow[i] < med).length;
    const level = drops >= 3 ? 'High' : drops >= 2 ? 'Medium' : 'Low';
    flags.replaceChildren();
    odd.forEach(i => make('circle', { class: 'flag', cx: px(i), cy: py(flow[i]), r: 14 }, flags));
    const risk = $('#risk');
    risk.textContent = `${level} risk`; risk.dataset.level = level;
  }
  $('#sens').oninput = judge; judge();
  chart.addEventListener('pointermove', e => {
    const r = chart.getBoundingClientRect();
    const i = Math.round(clamp(((e.clientX - r.x) / r.width * 1000 - 10) / 980) * (flow.length - 1));
    cursor.setAttribute('r', 7); cursor.setAttribute('cx', px(i)); cursor.setAttribute('cy', py(flow[i]));
    const v = flow[i];
    const why = !odd.includes(i) ? 'in the normal range' : v < med ? 'flagged: far below a typical week' : 'flagged: unusually high, worth checking';
    $('#explain').textContent = `Week ${i + 1}: ${v < 0 ? 'down' : 'up'} ₹${Math.abs(v)}k, ${why}.`;
  });

  /* ---------- skills: two rows of icons ---------- */
  const places = {
    'AI Engineer Intern': ['Next.js', 'React', 'React Native', 'Node.js', 'REST APIs', 'OpenCV', 'Scikit-Learn', 'Pandas', 'Embeddings', 'Vector Search', 'RAG', 'LLM APIs'],
    'Full Stack Intern': ['Supabase', 'Microservices'],
    'CafeSync': ['Next.js', 'TypeScript', 'PostgreSQL', 'Tailwind CSS'],
    'Clinic Scribe': ['Next.js', 'FastAPI', 'PostgreSQL', 'Python', 'LLM APIs'],
    'School ERP': ['Next.js', 'PostgreSQL', 'NextAuth', 'React Native', 'Expo'],
    'MSME Finance Agent': ['Python', 'Scikit-Learn', 'Pandas', 'FastAPI', 'REST APIs']
  };
  const logo = slug => `<img alt="" src="https://cdn.jsdelivr.net/gh/devicons/devicon@2.16.0/icons/${slug}/${slug}-${slug === 'amazonwebservices' ? 'original-wordmark' : 'original'}.svg">`;
  // ideas and tools without a logo on the CDN get their own drawing
  const draw = d => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}"/></svg>`;
  const rows = [
    ['rowA', [
      ['Python', logo('python')], ['TypeScript', logo('typescript')], ['JavaScript', logo('javascript')], ['Java', logo('java')], ['C++', logo('cplusplus')],
      ['SQL', draw('M8 11c0-8 32-8 32 0s-32 8-32 0v26c0 8 32 8 32 0V11M8 24c0 8 32 8 32 0')],
      ['Next.js', logo('nextjs')], ['React', logo('react')], ['React Native', logo('react') + draw('M17 4h14v40H17zM22 39h4')],
      ['Expo', draw('M6 40 24 8l18 32-6 2-12-20-12 20z')], ['Node.js', logo('nodejs')], ['Express.js', logo('express')], ['HTML5', logo('html5')], ['CSS3', logo('css3')], ['Tailwind CSS', logo('tailwindcss')],
      ['REST APIs', draw('M6 17h32l-9-9M42 31H10l9 9')],
      ['NextAuth', draw('M24 5 8 11v12c0 10 7 17 16 20 9-3 16-10 16-20V11zM17 24l5 5 10-11')]
    ]],
    ['rowB', [
      ['Scikit-Learn', logo('scikitlearn')], ['NumPy', logo('numpy')], ['Pandas', logo('pandas')], ['OpenCV', logo('opencv')], ['FastAPI', logo('fastapi')],
      ['Embeddings', draw('M9 36h.1M17 22h.1M27 31h.1M24 10h.1M37 19h.1M39 38h.1')],
      ['Vector Search', draw('M21 36a15 15 0 1 1 0-30 15 15 0 0 1 0 30zM32 32l11 11M15 23l12-6')],
      ['RAG', draw('M10 5h19l9 9v29H10zM29 5v9h9M17 25h14M17 33h9')],
      ['LLM APIs', draw('M6 8h36v26H22L12 43v-9H6zM15 21h.1M24 21h.1M33 21h.1')],
      ['Microservices', draw('M6 6h14v14H6zM28 6h14v14H28zM17 28h14v14H17zM13 20l9 8M35 20l-9 8')],
      ['PostgreSQL', logo('postgresql')], ['MySQL', logo('mysql')], ['MongoDB', logo('mongodb')], ['Supabase', logo('supabase')],
      ['AWS S3', logo('amazonwebservices')], ['Git', logo('git')], ['GitHub', logo('github')], ['Figma', logo('figma')], ['VS Code', logo('vscode')]
    ]]
  ];
  const proof = $('#proof'), skillsBox = $('.skills');
  function pick(name) {
    const used = Object.keys(places).filter(k => places[k].includes(name));
    proof.textContent = used.length ? `${name}: used in ${used.join(', ')}.` : `${name}: part of my toolkit.`;
    $$('.tile', skillsBox).forEach(t => t.classList.toggle('on', t.title === name));
  }
  rows.forEach(([id, list]) => {
    const belt = document.createElement('div');
    belt.className = 'belt';
    // the list is laid out twice so the loop has no seam
    [0, 1].forEach(copy => list.forEach(([name, art]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tile'; b.title = name; b.innerHTML = art;
      b.setAttribute('aria-label', name);
      if (copy) { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); }
      b.onclick = b.onpointerenter = () => pick(name);
      belt.append(b);
    }));
    $('#' + id).append(belt);
  });

  /* ---------- CafeSync: order, kitchen, bill ---------- */
  const order = new Map(), steps = ['Start cooking', 'Mark ready', 'Mark served', 'Served'];
  let step = 0;
  const rupees = v => '₹' + v.toFixed(2);
  function drawOrder() {
    const items = [...order];
    $('#ticket').innerHTML = items.length
      ? items.map(([name, i]) => `<li><span>${i.qty} × ${name}</span><em>${['New', 'Cooking', 'Ready', 'Served'][step]}</em></li>`).join('')
      : '<li>Tap a dish to send an order.</li>';
    const total = items.reduce((sum, [, i]) => sum + i.qty * i.price, 0);
    $('#sub').textContent = rupees(total);
    $('#cgst').textContent = $('#sgst').textContent = rupees(total * .025);
    $('#total').textContent = rupees(total * 1.05);
    $('#advance').textContent = steps[step];
    $('#advance').disabled = !items.length || step === 3;
  }
  $$('#menu button').forEach(b => b.onclick = () => {
    if (step === 3) order.clear();
    step = 0;
    const name = b.firstChild.textContent.trim();
    const item = order.get(name) ?? { qty: 0, price: +b.dataset.price };
    item.qty++;
    order.set(name, item);
    drawOrder();
  });
  $('#advance').onclick = () => { step++; drawOrder(); };
  drawOrder();

  /* ---------- Clinic Scribe: conversation to note ---------- */
  const talk = $$('#talk li'), parts = $$('#soap dd'), writeBtn = $('#write');
  writeBtn.onclick = () => {
    writeBtn.disabled = true;
    parts.forEach(d => d.classList.remove('on'));
    talk.forEach((li, i) => setTimeout(() => {
      talk.forEach(l => l.classList.toggle('on', l === li));
      parts[i].classList.add('on');
      if (i === talk.length - 1) { writeBtn.disabled = false; writeBtn.textContent = 'Write it again'; }
    }, calm ? 0 : i * 800));
  };

  /* ---------- certificates: tap a card to see it full size ---------- */
  const viewer = $('#viewer'), viewerImg = $('#viewerImg');
  $$('button.cert').forEach(card => card.onclick = () => {
    viewerImg.src = card.dataset.full;
    viewerImg.alt = card.dataset.name + ' certificate';
    $('#viewerName').textContent = card.dataset.name;
    viewer.showModal();
  });
  viewer.onclick = e => { if (e.target === viewer) viewer.close(); };

  /* ---------- project stack: each card leaves its number and title showing ---------- */
  const deck = $('.deck'), cards = $$('.card', deck);
  const STRIP = 58, FIRST = 16;
  let folding = false;
  cards.forEach((card, i) => {
    const head = $('header', card), title = $('h3', card);
    const body = document.createElement('div'), inner = document.createElement('div');
    body.className = 'body';
    inner.append(...[...card.children].filter(el => el !== head));
    body.append(inner); card.append(body);
    const open = document.createElement('button');
    open.type = 'button'; open.className = 'opener'; open.textContent = title.textContent;
    title.replaceChildren(open);
    head.onclick = e => { if (!e.target.closest('a')) openCard(i); };
  });
  function setOpen(i) {
    cards.forEach((c, k) => {
      c.classList.toggle('open', k === i);
      $('.opener', c).setAttribute('aria-expanded', k === i);
    });
  }
  function openCard(i) {
    const behaviour = calm ? 'auto' : 'smooth';
    if (folding) {
      setOpen(cards[i].classList.contains('open') ? -1 : i);
      // wait for the other card to finish closing before lining this one up
      setTimeout(() => cards[i].scrollIntoView({ behavior: behaviour, block: 'start' }), calm ? 0 : 520);
      return;
    }
    // measure where the card sits when nothing is stuck, then scroll there
    deck.classList.add('measuring');
    const y = cards[i].getBoundingClientRect().top + scrollY;
    deck.classList.remove('measuring');
    const zoom = +cards[i].style.zoom || 1;
    scrollTo({ top: y - (FIRST + i * STRIP) * zoom, behavior: behaviour });
  }
  function placeCards() {
    deck.classList.remove('fold');
    cards.forEach(c => c.style.cssText = '');
    const tallest = Math.max(...cards.map(c => c.offsetHeight));
    // shrink to fit short laptop screens; phones get tap-to-open instead
    const zoom = Math.min(1, (innerHeight - 8) / (FIRST + (cards.length - 1) * STRIP + tallest));
    folding = innerWidth <= 760 || zoom < .66;
    deck.classList.toggle('fold', folding);
    if (folding) { if (!$('.card.open', deck)) setOpen(0); return; }
    cards.forEach((c, i) => {
      c.classList.remove('open');
      $('.opener', c).removeAttribute('aria-expanded');
      c.style.zoom = zoom;
      c.style.height = tallest + 'px';
      c.style.top = FIRST + i * STRIP + 'px';
      // equal reach, so every strip leaves the screen together at the end
      c.style.marginBottom = (cards.length - 1 - i) * STRIP + 'px';
    });
  }
  let queued = false;
  function frame() {
    queued = false;
    const r = ink.getBoundingClientRect();
    const lit = calm ? words.length : clamp((innerHeight * .9 - r.top) / (r.height + innerHeight * .25)) * words.length;
    words.forEach((w, i) => w.classList.toggle('lit', i < lit));
  }
  const kick = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', kick, { passive: true });
  const relayout = () => { placeCards(); kick(); };
  addEventListener('resize', relayout);
  addEventListener('load', relayout);
  document.fonts?.ready.then(relayout);

  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('seen');
    if (e.target === phone && !scanBtn.hidden) scan();
    seen.unobserve(e.target);
  }), { threshold: .3 });
  [...$$('h2'), ...$$('.rise'), chart, phone].forEach(el => seen.observe(el));

  /* ---------- quick view, copy, contact form ---------- */
  const quick = $('#quick');
  $('#quickOpen').onclick = () => quick.showModal();
  quick.onclick = e => { if (e.target === quick) quick.close(); };
  $('#copy').onclick = async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText('vaishnavish0956@gmail.com'); b.textContent = 'Email copied'; }
    catch { getSelection().selectAllChildren($('#mail')); b.textContent = 'Press Ctrl+C to copy'; }
  };
  $('#form').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    location.href = `mailto:vaishnavish0956@gmail.com?subject=${encodeURIComponent('Hello from ' + f.get('name'))}&body=${encodeURIComponent(f.get('message') + '\n\n' + f.get('name') + '\n' + f.get('email'))}`;
  };

  placeCards();
  kick();

  /* ---------- signature loader, on every visit ---------- */
  const loader = $('#loader');
  let left = false;
  const leave = () => {
    if (left) return;
    left = true;
    loader.classList.add('out');
    document.body.classList.remove('loading');
    setTimeout(() => loader.remove(), 900);
  };
  loader.onclick = leave;
  addEventListener('keydown', leave, { once: true });
  // wait for the script font so the signature never starts in a fallback face
  const font = document.fonts?.load('100px "Mrs Saint Delafield"') ?? Promise.resolve();
  Promise.race([font, new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => {
    loader.classList.add('write');
    setTimeout(leave, calm ? 600 : 2900);
  });
})();
