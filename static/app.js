const $ = id => document.getElementById(id)
const teacher = location.pathname === '/'
const id = sessionStorage.tempo ||= Array.from(crypto.getRandomValues(new Uint8Array(16)),
  n => n.toString(16).padStart(2, '0')).join('')
const labels = ['Tout est clair', 'Un exemple, svp', 'Je suis perdu·e']
const colors = ['#1ab595', '#ffae41', '#f46b76']
const paths = {
  "book": "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  "users": "M15 21v-2a6 5 0 0 0-12 0v2 M9 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8 M16 4q6 4 0 7m1 4q5 1 5 6",
  "arrow": "M6 18 18 6M6 6h12v12",
  "pulse": "M2 12h5l3-9 4 18 3-9h5",
  "chat": "M8 4h8q5 0 5 5v5q0 4-5 4h-5l-6 4v-5q-2-1-2-4V9q0-5 5-5M8 10h8m-8 4h5",
  "expand": "M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5",
  "prev": "m15 6-6 6 6 6",
  "next": "m9 6 6 6-6 6",
  "send": "M21 3 3 10l8 3 3 8 7-18ZM11 13 21 3",
  "check": "m5 12 5 5 9-10",
  "bulb": "M9 17c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8ZM10 21h4",
  "bolt": "M14 2 4 14h7l-1 8 10-13h-7Z",
  "play": "M6 4v16l13-8Z",
  "question": "M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3v.1M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0",
  "close": "m6 6 12 12M18 6 6 18"
}
function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}
const sum = values => values.reduce((a,b) => a+b, 0)
let state, busy = false, timer, sequence = 0
$('role').textContent = teacher ? 'Professeur' : 'Étudiant'
$('pulse').textContent = teacher ? 'Compréhension' : 'Vous suivez ?'
$('inbox').textContent = teacher ? 'Questions à traiter' : 'Poser une question'
$('invite').hidden = !teacher
$('form').hidden = teacher

document.body.className = teacher ? 'teacher' : 'student'
document.title = `Tempo · ${$('role').textContent} · Article 29 LEC`
document.querySelectorAll('[data-icon]').forEach(el => {
  el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon))
})
const field = document.querySelector('textarea')
field.oninput = () => $('length').textContent = field.value.length + ' / 240'

function notice(message, success = false) {
  $('toast').classList.toggle('success', success)
  clearTimeout(timer)
  $('toast').textContent = message
  $('toast').hidden = false
  timer = setTimeout(() => $('toast').hidden = true, 3500)
}

// Discard a poll that was overtaken by a user action.
async function sync(action, value) {
  if (busy) return false
  busy = !!action
  const request = ++sequence
  try {
    const response = await fetch('/api', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({teacher,id,action,value,version:state?.version}),
      signal:AbortSignal.timeout(5000)
    })
    const data = await response.json()
    if (request !== sequence) return false
    if (!response.ok) {
      if (!state) $('loading').textContent = data.error
      notice(data.error)
      if (response.status === 403) $('status').textContent = 'Accès refusé'
      return false
    }
    $('status').textContent = 'En direct'
    $('status').className = 'ok'
    if (JSON.stringify(data) !== JSON.stringify(state)) {
      render(data)
      state = data
    }
    return true
  } catch (error) {
    if (request === sequence) {
      $('loading').textContent = 'Connexion interrompue. Nouvelle tentative…'
      $('status').textContent = 'Reconnexion…'
      $('status').className = ''
      if (action) notice('Envoi non confirmé. Vérifiez la connexion.')
      console.error(error)
    }
    return false
  } finally {
    if (action) busy = false
  }
}

function sampleSlide(s) {
  const [title, text, prompt] = s.slide
  const tree = `<path fill="#7dd5bd" d="M540 390Q580 292 684 321T800 290V450H500Z"/>
    <path fill="#328d88" d="M600 450Q704 305 800 334V450Z"/>
    <path fill="#1d3264" d="M660 420l-10-192q-76 9-87-50t50-74q6-61 61-59t57 64q65 12 40 78-17 43-88 41l-7 192Z"/>
    <path d="M668 362V106m0 93-65-49m65 18 61-46m-61 142 69-67" fill="none" stroke="#aec477" stroke-width="4"/>
    ` + [[611,133],[637,184],[688,86],[740,164],[709,195]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="13" fill="#ff9460"/>`).join('')
  const landscape = `<path fill="#7da884" d="M502 450Q550 232 800 205V450Z"/>
    <path fill="#2b6955" d="M530 450Q600 320 800 290V450Z"/>
    <path fill="#153f35" d="M570 450Q700 352 800 355V450Z"/>
    <path fill="none" stroke="#153f35" stroke-width="4" d="M548 282l68-104 52 13 80-122m-38 7 38-7 6 39"/>`
  return `<div class="sample"><div class="sheet">
    <svg viewBox="0 0 800 450" aria-hidden="true"><circle cx="690" cy="150" r="142" fill="#ffbb65"/>
    ${s.page===1 ? tree : landscape}</svg>
    <small>CAS PRATIQUE &nbsp; / &nbsp; 0${s.page} &nbsp; · &nbsp; DÉMO</small>
    <h3>${title}</h3><p>${text}</p><footer>${prompt}</footer></div></div>`
}

// Fit only blank outer margins. Keep the full page in the zoom dialog.
function fitPage(img) {
  img.classList.add('ready')
  const width = 640, height = 360
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const scale = Math.min(width/img.naturalWidth, height/img.naturalHeight)
  const w = img.naturalWidth * scale, h = img.naturalHeight * scale
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, (width-w)/2, (height-h)/2, w, h)
  const pixels = ctx.getImageData(0,0,width,height).data
  let margin = 0.11
  for (let y=0; y<height; y++) {
    for (let x=0; x<width; x++) {
      const p = (y*width+x)*4
      if (Math.min(pixels[p],pixels[p+1],pixels[p+2]) < 246) {
        margin = Math.min(margin, x/width, y/height, (width-x-1)/width, (height-y-1)/height)
      }
    }
  }
  img.style.setProperty('--fit', 1/(1-2*Math.max(0,margin-0.025)))
}

function render(s) {
  $('loading').hidden = true
  $('layout').hidden = false
  $('progress').style.width = 100*s.page/s.pages + '%'
  $('source').innerHTML = icon('book') + (s.sample ? 'Cas pratiques' : 'Support PDF')
  $('quiz').classList.toggle('active', s.phase !== 'idle')
  if (s.pages !== state?.pages) {
    $('page').replaceChildren(...Array.from({length:s.pages}, (_,i)=>new Option(i+1,i+1)))
    $('total').textContent = '/ '+s.pages
  }
  if (s.page !== state?.page || s.sample !== state?.sample) {
    $('stage').innerHTML = s.sample ? sampleSlide(s) : `<img alt="Support de cours · page ${s.page}" src="/slide/${s.page}">`
    const img = $('stage').querySelector('img')
    if (img) {
      img.onload = () => fitPage(img)
      img.onerror = () => {
        img.classList.add('ready')
        notice('Page indisponible. Rechargez la fenêtre.')
      }
    }
    $('page').value = s.page
    document.querySelector('dialog').close()
  }
  const locked = !teacher || s.phase !== 'idle'
  $('page').disabled = locked
  $('prev').hidden = $('next').hidden = !teacher
  $('prev').disabled = locked || s.page === 1
  $('next').disabled = locked || s.page === s.pages
  if (teacher) {
    $('people').innerHTML = icon('users') + s.online + ' en ligne'
    renderCounts(s)
    if (JSON.stringify(s.questions) !== JSON.stringify(state?.questions)) renderQuestions(s)
  } else {
    $('feedback').innerHTML = `<p>Votre retour sur la page ${s.page} reste anonyme.</p>` +
      labels.map((label,i)=>`<button data-action="signal" data-value="${i}" aria-pressed="${s.signal===i}" class="choice ${s.signal===i?'selected':''}"><span class="face">${icon(['check','bulb','question'][i])}</span>${label}<span class="radio">${s.signal===i?icon('check'):''}</span></button>`).join('')
    if (s.phase === 'vote' && state?.phase !== 'vote') {
      document.querySelector('dialog').close()
      requestAnimationFrame(()=>$('quiz').scrollIntoView({block:'nearest'}))
    }
  }
  if (teacher && s.phase !== 'idle' && state?.phase !== s.phase) {
    requestAnimationFrame(()=>$('quiz').scrollIntoView({block:'nearest'}))
  }
  const quiz = quizHTML(s)
  if ($('quiz').dataset.html !== quiz) {
    $('quiz').innerHTML = quiz
    $('quiz').dataset.html = quiz
  }
}

function renderCounts(s) {
  const total = sum(s.counts)
  const [,example,lost] = s.counts
  let advice = 'Invitez la classe à donner son avis sur cette page.'
  if (lost) advice = 'Faites une pause. Reformulez la notion avant de lancer le quiz.'
  else if (example) advice = 'Illustrez la notion avec un cas concret, puis vérifiez la compréhension.'
  else if (total) advice = 'Les retours sont positifs. Testez la compréhension avec le quiz.'
  let angle = 0
  const segments = s.counts.map((n,i) => {
    const start = angle
    angle += 360*n/(total || 1)
    return `${colors[i]} ${start}deg ${angle}deg`
  })
  const ring = total ? 'conic-gradient('+segments.join(',')+')' : '#e9edf6'
  $('feedback').innerHTML = `<div class="summary">
    <div class="ring" style="background:${ring}"><div><strong>${total}</strong>retour${total>1?'s':''}</div></div>
    <div class="legend">${labels.map((label,i)=>`<div class="metric">
      <i style="background:${colors[i]}"></i>${label}<b>${s.counts[i]}</b></div>`).join('')}</div>
    </div>
    <div class="tip">${icon('bulb')}<div><b>Conseil pédagogique · p. ${s.page}</b>${advice}</div></div>`
}

function renderQuestions(s) {
  $('amount').textContent = s.questions.length
  $('questions').innerHTML = s.questions.length ? '' : `<div class="empty">
    <svg width="50" height="42" viewBox="0 0 50 42" fill="none" stroke="#5153c9" stroke-width="2" aria-hidden="true">
    <rect x="14" y="9" width="34" height="26" rx="10" fill="#c8caff"/>
    <path fill="white" d="M3 13Q3 3 13 3H27Q37 3 37 13V19Q37 29 27 29H16L7 36V27Q3 25 3 19Z"/>
    <path d="M11 15h4m3 0h4m3 0h4"/></svg><b>Aucune question en attente</b><p>Les questions anonymes s’afficheront ici.</p></div>`
  for (const q of s.questions) {
    const article = document.createElement('article')
    article.innerHTML = `<small>PAGE ${q.page}</small><div></div><button data-action="resolve" data-value="${q.id}">${icon('check')} Marquer comme traitée</button>`
    article.querySelector('div').textContent = q.text
    $('questions').append(article)
  }
}

function quizHTML(s) {
  if (s.phase === 'idle') return teacher ? `<div class="launch"><span class="flash">${icon("bolt")}</span><div><small>QUIZ EXPRESS</small><h3>${s.title}</h3></div><button data-action="quiz">${icon('play')} Lancer le quiz</button></div>` : ''
  const review = s.phase === 'review'
  const results = s.results?.at(-1)
  let html = `<small>QUIZ · TOUR ${s.attempt}</small><h3>${s.prompt}</h3>`
  s.choices.forEach((choice,i) => {
    const mark = i === s.correct
    const letter = `<span class="letter">${mark ? icon('check') : 'ABC'[i]}</span>`
    if (teacher) {
      const percent = 100 * results[i] / (sum(results) || 1)
      html += `<div class="result ${mark?'correct':''}">
        <div class="fill" style="width:${percent}%"></div>${letter}${choice}
        <b>${results[i]} vote${results[i]>1?'s':''}</b></div>`
    } else {
      html += `<button data-action="answer" data-value="${i}" class="option ${i===s.answer?'selected':''} ${mark?'correct':''}"
        ${review||s.answer!==null?'disabled':''}>${letter}${choice} ${i===s.answer?'<b>Votre choix</b>':''}</button>`
    }
  })
  if (review) {
    if (teacher) {
      html += '<p>Bonnes réponses</p><div class="scores">'+s.results.map((r,i)=>
        `<div>Tour ${i+1} : <b>${s.scores[i]}/${sum(r)}</b>
        <progress value="${s.scores[i]}" max="${sum(r)}"></progress></div>`).join('')+'</div>'
    } else {
      html += `<p><b>${s.answer===null?'Tour terminé':s.answer===s.correct?'Bonne réponse !':'À revoir'}</b></p>`
    }
    html += `<p>${s.explanation}</p>`
  } else if (!teacher && s.answer!==null) html += '<p>Réponse reçue. En attente de la correction…</p>'
  if (teacher) html += `<div class="row"><button class="secondary" data-action="close">Terminer</button>${review?(s.attempt===1?'<button data-action="quiz">Revoter sur un autre cas</button>':''):`<button data-action="review" ${sum(results)?'':'disabled'}>Corriger (${sum(results)})</button>`}</div>`
  return html
}

$('page').onchange = async () => {
  const target = Number($('page').value)
  $('page').value = state.page
  await sync('page',target)
}
$('next').onclick = () => sync('page',state.page+1)
$('prev').onclick = () => sync('page',state.page-1)
$('form').onsubmit = async event => {
  event.preventDefault()
  if (!field.value.trim()) return notice('Écrivez une question avant l’envoi.')
  field.disabled = true
  if (await sync('ask',field.value)) {
    field.value = ''
    field.oninput()
    notice('Question transmise au professeur.', true)
  }
  field.disabled = false
}
document.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]')
  if (!button) return
  const {action,value} = button.dataset
  if (await sync(action,Number(value))) {
    if (action==='signal') notice('Retour enregistré.', true)
    if (action==='resolve') notice('Question traitée.', true)
  }
})
const dialog = document.querySelector('dialog')
$('stage').onclick = $('zoom').onclick = () => {
  $('large').innerHTML = $('stage').innerHTML
  dialog.querySelector('img')?.classList.add('ready')
  dialog.showModal()
}
$('stage').onkeydown = event => {
  if (['Enter', ' '].includes(event.key)) {
    event.preventDefault()
    $('zoom').click()
  }
}
$('large').onclick = event => event.target.classList.toggle('big')
$('exit').onclick = () => dialog.close()
async function poll() {
  await sync()
  setTimeout(poll,850)
}
poll()